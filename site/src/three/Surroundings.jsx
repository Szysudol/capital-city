// Everything around the money towers: a coastal city on a sunny afternoon,
// with four districts (see DISTRICTS in theme.js). Every district gets the
// same core: paving and lawns, a ring road and avenue, street lamps and a park
// belt. Only the district you are in is drawn: everything further away fades
// into haze (see FocusFog in Scene.jsx), so the towers stay the main show.
//
//   Nature    - trees, the park belts, fountains and ponds
//   Outskirts - the grid of ordinary streets and buildings across the island
//   Transit   - Downtown Bay's elevated train, station and subway entrances
//   Coast     - beach, boardwalk, sea, pier with the big wheel, lighthouse, boats
//   Landmarks - port, chip factories, data centres, lake, solar farm, stadium,
//               wind turbines and a rocket
//   Traffic   - cars, taxis, buses and people on the move

import { useMemo } from 'react'
import * as THREE from 'three'
import Many from './Many'
import { DistrictGreen, IslandTrees } from './Nature'
import Outskirts from './Outskirts'
import Transit from './Transit'
import Coast from './Coast'
import Landmarks from './Landmarks'
import { People, Vehicles } from './Traffic'
import { AVE, box, BX, BZ, OUTER, OUTERZ, RW, WALK } from './cityPlan'
import { HILL_TOP, HILL_FOOT } from './hill'
import { roadTexture } from './textures'
import { HILL, lot } from './layout'
import { ROW_COLORS, ROW_TINTS, SCENE, STREETS } from '../theme'

export default function Surroundings({ low, reduce, portrait, district }) {
  const center = district.center
  return (
    <group>
      <group position={[center[0], 0, center[1]]}>
        <District />
        <Hill />
        <Roads />
        <Lamps />
        <DistrictGreen low={low} reduce={reduce} active />
        <group position-y={HILL}>
          <RowSigns portrait={portrait} />
          <RowGlow />
        </group>
      </group>
      <IslandTrees low={low} center={center} />
      <Outskirts low={low} center={center} />
      {district.id === 'downtown' && <Transit reduce={reduce} />}
      <Coast low={low} reduce={reduce} />
      <Landmarks reduce={reduce} district={district.id} />
      {!reduce && <Vehicles low={low} center={center} />}
      {!reduce && <People low={low} center={center} />}
    </group>
  )
}

/** The money district's sidewalks: one slab under the ring road and everything inside it. */
function District() {
  return (
    <mesh geometry={box} position={[0, 0, 0]} scale={[(OUTER + WALK) * 2, 0.03, (OUTERZ + WALK) * 2]} receiveShadow>
      <meshStandardMaterial color={SCENE.pavement} roughness={0.95} />
    </mesh>
  )
}

/**
 * The low hill the towers stand on: a stone plaza on top, grassy banks
 * sloping down to the sidewalk, a stone edge along the top, a paved promenade
 * between the two rows, and steps up from both ends of the promenade.
 */
const STONE = '#d4cbbb', PROMENADE = '#cbbfa9'
function Hill() {
  const bank = useMemo(() => {
    // four sloping sides: from the plateau's edge (HILL_TOP, at height HILL) down to the foot (HILL_FOOT)
    const [tx, tz] = HILL_TOP, [fx, fz] = HILL_FOOT
    const top = [[-tx, -tz], [tx, -tz], [tx, tz], [-tx, tz]], foot = [[-fx, -fz], [fx, -fz], [fx, fz], [-fx, fz]]
    const pos = []
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      const a = [...foot[i]], b = [...foot[j]], c = [...top[j]], d = [...top[i]]
      const v = (p, y) => [p[0], y, p[1]]
      // two triangles, wound so they face outwards
      pos.push(...v(a, 0.03), ...v(d, HILL), ...v(c, HILL), ...v(a, 0.03), ...v(c, HILL), ...v(b, 0.03))
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.computeVertexNormals()
    return g
  }, [])
  const parts = useMemo(() => {
    const [tx, tz] = HILL_TOP, fx = HILL_FOOT[0]
    const edge = 0.07
    const coping = [
      { p: [0, HILL - 0.012, -tz], s: [tx * 2 + edge, 0.04, edge] },
      { p: [0, HILL - 0.012, tz], s: [tx * 2 + edge, 0.04, edge] },
      { p: [-tx, HILL - 0.012, 0], s: [edge, 0.04, tz * 2] },
      { p: [tx, HILL - 0.012, 0], s: [edge, 0.04, tz * 2] },
    ]
    // steps up from each end of the promenade
    const steps = []
    const N = 5, run = (fx - tx) / N
    for (const sx of [-1, 1]) for (let k = 0; k < N; k++) {
      const x = sx * (fx - run * (k + 0.5))
      steps.push({ p: [x, 0, 0], s: [run + 0.01, (HILL * (k + 1)) / N, AVE * 2] })
    }
    return { coping, steps }
  }, [])
  const [tx, tz] = HILL_TOP
  return (
    <group>
      <mesh geometry={bank} receiveShadow castShadow>
        <meshStandardMaterial color={SCENE.grass} roughness={1} />
      </mesh>
      {/* the plateau, and the promenade down its middle */}
      <mesh geometry={box} scale={[tx * 2, HILL, tz * 2]} receiveShadow>
        <meshStandardMaterial color={SCENE.plaza} roughness={0.95} />
      </mesh>
      <mesh geometry={box} position={[0, HILL, 0]} scale={[tx * 2 - 0.1, 0.012, AVE * 2]} receiveShadow>
        <meshStandardMaterial color={PROMENADE} roughness={0.9} />
      </mesh>
      <Many geometry={box} items={[...parts.coping, ...parts.steps]} receiveShadow castShadow>
        <meshStandardMaterial color={STONE} roughness={0.85} />
      </Many>
    </group>
  )
}

/** Asphalt with dashed centre lines: the ring road, the avenue, and zebra crossings. */
function Roads() {
  const roads = useMemo(() => {
    const base = roadTexture()
    const make = (len, width) => { const t = base.clone(); t.repeat.set(1, len / width); return t }
    return [
      // [x, z, width, length, runs along x?]
      [0, OUTERZ - RW / 2, RW, OUTER * 2, true],
      [0, -OUTERZ + RW / 2, RW, OUTER * 2, true],
      [OUTER - RW / 2, 0, RW, BZ * 2, false],
      [-OUTER + RW / 2, 0, RW, BZ * 2, false],
    ].map(([x, z, w, len, alongX]) => ({ x, z, w, len, alongX, tex: make(len, w) }))
  }, [])
  const stripes = useMemo(() => {
    const list = []
    // across the ring road at each corner, and in front of the steps up the hill
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let i = 0; i < 6; i++) {
      list.push({ p: [sx * (BX - 0.35), 0.046, sz * (BZ + 0.12 + i * 0.2)], s: [0.4, 0.004, 0.09] })
    }
    for (const sx of [-1, 1]) for (let i = 0; i < 6; i++) list.push({ p: [sx * (BX + 0.12 + i * 0.2), 0.046, 0], s: [0.09, 0.004, 0.9] })
    return list
  }, [])
  return (
    <group>
      {roads.map((r, i) => (
        <mesh key={i} position={[r.x, 0.042, r.z]} rotation={[-Math.PI / 2, 0, r.alongX ? Math.PI / 2 : 0]} receiveShadow>
          <planeGeometry args={[r.w, r.len]} />
          <meshStandardMaterial map={r.tex} roughness={0.92} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-2} />
        </mesh>
      ))}
      <Many geometry={box} items={stripes}>
        <meshStandardMaterial color="#ece6d6" roughness={0.8} />
      </Many>
    </group>
  )
}

/**
 * The two row names, "Where revenue goes" and "Where cash goes": solid signs
 * on two posts, planted on the hill just past the right-hand end of each row,
 * in line with it. They are square to the city (never turned): on wide screens
 * they face the front, and on tall screens (where the city is turned and you
 * look along the rows) they face down the row towards you. Where a tower or
 * tree stands in front, the sign shows faintly through it, like the flags.
 */
const SIGN_W = 2.0, SIGN_H = 0.96, SIGN_LIFT = 0.3, SIGN_T = 0.06
const signGeo = new THREE.PlaneGeometry(SIGN_W, SIGN_H)
const postGeo = new THREE.CylinderGeometry(0.035, 0.035, 1, 10).translate(0, 0.5 - 0.15, 0) // starts a little below ground, so it never looks perched

function RowSigns({ portrait }) {
  const mats = useMemo(() => STREETS.map((street, i) => {
    const t = signTexture(street.title, street.subtitle, ROW_COLORS[i])
    return {
      face: new THREE.MeshBasicMaterial({ map: t, toneMapped: false }),
      ghost: new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.45, depthWrite: false, depthFunc: THREE.GreaterDepth, toneMapped: false, fog: false }),
      frame: new THREE.MeshStandardMaterial({ color: ROW_COLORS[i], roughness: 0.6 }),
    }
  }), [])
  return STREETS.map((street, i) => {
    const [endX, z] = lot(street.metrics.at(-1))
    const tip = endX + 0.66 // the far edge of the last tower's lot
    // wide screens: the sign continues the row, facing the front; tall screens: it stands across the row's end, facing along it
    const pos = portrait ? [tip + 0.3, 0, z] : [tip + 0.14 + SIGN_W / 2, 0, z]
    const turn = portrait ? Math.PI / 2 : 0
    return (
      <group key={street.id} position={pos} rotation-y={turn} scale={portrait ? 0.9 : 1}>
        {[-1, 1].map((sx) => (
          <mesh key={sx} geometry={postGeo} position-x={sx * (SIGN_W / 2 - 0.12)} scale-y={SIGN_LIFT + SIGN_H * 0.9 + 0.15} castShadow>
            <meshStandardMaterial color="#3a3d42" roughness={0.45} metalness={0.6} />
          </mesh>
        ))}
        <group position-y={SIGN_LIFT + SIGN_H / 2}>
          {/* the board, with the writing on both sides (the back one turned round so it reads the right way) */}
          <mesh scale={[SIGN_W + 0.05, SIGN_H + 0.05, SIGN_T]} material={mats[i].frame} castShadow>
            <boxGeometry />
          </mesh>
          {[0, Math.PI].map((back) => (
            <group key={back} rotation-y={back}>
              <mesh geometry={signGeo} material={mats[i].face} position-z={SIGN_T / 2 + 0.002} />
              <mesh geometry={signGeo} material={mats[i].ghost} position-z={SIGN_T / 2 + 0.002} renderOrder={-1} />
            </group>
          ))}
        </group>
      </group>
    )
  })
}

/** Split a line of text into two lines of about the same width. */
function halves(ctx, text) {
  const words = text.split(' ')
  let best = null
  for (let k = 1; k < words.length; k++) {
    const pair = [words.slice(0, k).join(' '), words.slice(k).join(' ')]
    const w = Math.max(...pair.map((t) => ctx.measureText(t).width))
    if (!best || w < best.w) best = { pair, w }
  }
  return best ? best.pair : [text]
}

/** The sign: a rounded panel in the row's colour (slightly see-through), a big title and a readable line under it. */
function signTexture(title, subtitle, color) {
  const c = document.createElement('canvas')
  c.width = 1080; c.height = 528
  const ctx = c.getContext('2d')
  const font = '"Josefin Sans Variable", "Josefin Sans", system-ui, sans-serif'
  const room = c.width - 110
  const fit = (text, weight, max) => {
    let size = max
    ctx.font = `${weight} ${size}px ${font}`
    while (ctx.measureText(text).width > room && size > 20) { size -= 2; ctx.font = `${weight} ${size}px ${font}` }
    return size
  }
  const draw = () => {
    ctx.clearRect(0, 0, c.width, c.height)
    ctx.fillStyle = color
    ctx.fillRect(0, 0, c.width, c.height)
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 10
    ctx.strokeRect(26, 26, c.width - 52, c.height - 52)
    ctx.fillStyle = '#ffffff'
    ctx.textAlign = 'center'
    const t = title.toUpperCase()
    const ts = fit(t, 700, 132)
    const titleBase = 92 + ts * 0.82
    ctx.fillText(t, c.width / 2, titleBase)
    // the explanation, on up to two lines, big enough to read
    ctx.font = `500 70px ${font}`
    const lines = ctx.measureText(subtitle).width > room ? halves(ctx, subtitle) : [subtitle]
    const ss = Math.min(...lines.map((l) => fit(l, 500, 70)))
    ctx.font = `500 ${ss}px ${font}`
    lines.forEach((l, k) => ctx.fillText(l, c.width / 2, titleBase + 52 + ss * (0.85 + k * 1.12)))
  }
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  draw()
  document.fonts?.load(`700 100px ${font}`).then(() => { draw(); tex.needsUpdate = true })
  return tex
}

/**
 * A soft wash of the row's colour on the ground under each row of towers
 * (blue for revenue, green for cash), so you can tell the rows apart at a glance.
 */
function RowGlow() {
  const shape = useMemo(() => softRect(), [])
  return STREETS.map((street, i) => {
    const first = lot(street.metrics[0]), last = lot(street.metrics.at(-1))
    return (
      <mesh key={street.id} rotation-x={-Math.PI / 2} position={[(first[0] + last[0]) / 2, 0.024, first[1]]}>
        <planeGeometry args={[last[0] - first[0] + 2.2, 1.7]} />
        <meshBasicMaterial color={ROW_TINTS[i]} alphaMap={shape} transparent opacity={0.75} depthWrite={false} toneMapped={false}
          polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-4} />
      </mesh>
    )
  })
}

/** A white rounded rectangle with soft, blurred edges (for alpha maps). */
function softRect() {
  const c = document.createElement('canvas')
  c.width = 256; c.height = 128
  const ctx = c.getContext('2d')
  ctx.filter = 'blur(12px)'
  ctx.fillStyle = '#fff'
  ctx.beginPath(); ctx.roundRect(26, 26, 204, 76, 30); ctx.fill()
  return new THREE.CanvasTexture(c)
}

/** Street lamps around the ring road. */
const poleGeo = new THREE.CylinderGeometry(0.011, 0.013, 1, 6).translate(0, 0.5, 0)
function Lamps() {
  const parts = useMemo(() => {
    const spots = []
    for (let x = -BX + 0.6; x <= BX - 0.5; x += 2.2) for (const sz of [-1, 1]) spots.push([x, sz * (BZ - 0.08), sz > 0 ? 0 : Math.PI])
    for (let z = -BZ + 0.9; z <= BZ - 0.8; z += 2.2) for (const sx of [-1, 1]) {
      if (Math.abs(z) > AVE + 0.15) spots.push([sx * (BX - 0.08), z, sx > 0 ? Math.PI / 2 : -Math.PI / 2]) // none in front of the steps
    }
    return {
      poles: spots.map(([x, z]) => ({ p: [x, 0.03, z], s: [1, 0.36, 1] })),
      heads: spots.map(([x, z, r]) => ({ p: [x + Math.sin(r) * 0.07, 0.38, z + Math.cos(r) * 0.07], r, s: [0.05, 0.022, 0.13] })),
    }
  }, [])
  return (
    <group>
      <Many geometry={poleGeo} items={parts.poles} castShadow>
        <meshStandardMaterial color="#3c3d3f" roughness={0.5} metalness={0.6} />
      </Many>
      <Many geometry={box} items={parts.heads} castShadow>
        <meshStandardMaterial color="#2f3032" emissive="#ffd9a0" emissiveIntensity={0.25} roughness={0.4} />
      </Many>
    </group>
  )
}
