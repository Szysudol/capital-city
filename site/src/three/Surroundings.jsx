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

import { useMemo, useState } from 'react'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import Many from './Many'
import { DistrictGreen, IslandTrees } from './Nature'
import Outskirts from './Outskirts'
import Transit from './Transit'
import Coast from './Coast'
import Landmarks from './Landmarks'
import Grounds from './Grounds'
import { People, Vehicles } from './Traffic'
import { AVE, box, BX, BZ, OUTER, OUTERZ, RW, WALK } from './cityPlan'
import { HILL_TOP, HILL_FOOT } from './hill'
import { roadTexture } from './textures'
import { HILL, lot, LOT, SIGN_D, SIGN_RIM, SIGN_W, SIGN_X } from './layout'
import { ROW_COLORS, ROW_TINTS, SCENE, STREETS } from '../theme'

/**
 * districts: the ones to draw, the one you are in first. While the camera
 * flies to another district, the one you are leaving stays drawn until it is
 * lost in the haze, so nothing vanishes in front of you.
 */
export default function Surroundings({ low, reduce, portrait, districts }) {
  const centers = useMemo(() => districts.map((d) => d.center), [districts])
  return (
    <group>
      {districts.map((d, i) => <DistrictCore key={d.id} district={d} active={i === 0} low={low} reduce={reduce} portrait={portrait} />)}
      <IslandTrees low={low} centers={centers} />
      <Outskirts low={low} centers={centers} />
      <Coast low={low} reduce={reduce} />
    </group>
  )
}

/** One district: its hill, roads, rows and plaques, landmarks, their grounds, and its traffic. */
function DistrictCore({ district, active, low, reduce, portrait }) {
  const center = district.center
  return (
    <group>
      <group position={[center[0], 0, center[1]]}>
        <District />
        <Hill />
        <Roads />
        <Lamps />
        <DistrictGreen low={low} reduce={reduce} active={active} />
        <group position-y={HILL}>
          <RowPaving />
          <Lots />
          <RowSigns portrait={portrait} />
        </group>
      </group>
      {district.id === 'downtown' && <Transit reduce={reduce} />}
      <Landmarks reduce={reduce} district={district.id} />
      <Grounds district={district.id} low={low} reduce={reduce} />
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
 * The two row names, "Where revenue goes" and "Where cash goes": plaques lying
 * flat on the hill, face up, filling the right-hand end of each row (see
 * SIGN_X in layout.js). They lie the same way on every screen; only the
 * lettering turns, so it reads from where you look: from the front on wide
 * screens, and from the row's end on tall ones (where the city is turned).
 * Hover over one (or tap it on a phone) and a note beside it says what the row
 * means. Where a tower stands in front, the plaque shows faintly through it.
 */
const SIGN_T = 0.07
const plaqueGeo = new THREE.PlaneGeometry(SIGN_W, SIGN_D).rotateX(-Math.PI / 2)

function RowSigns({ portrait }) {
  const [open, setOpen] = useState(null)
  const mats = useMemo(() => STREETS.map((street, i) => {
    const t = signTexture(street.title, ROW_COLORS[i], portrait)
    return {
      face: new THREE.MeshBasicMaterial({ map: t, toneMapped: false }),
      ghost: new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.45, depthWrite: false, depthFunc: THREE.GreaterDepth, toneMapped: false, fog: false }),
    }
  }), [portrait])
  // the note sits just off the plaque's right-hand side as you see it (the city is turned on tall screens)
  const notePos = portrait ? [0, 0.1, -(SIGN_D + SIGN_RIM) / 2 - 0.12] : [(SIGN_W + SIGN_RIM) / 2 + 0.12, 0.1, 0]
  return STREETS.map((street, i) => {
    const z = lot(street.metrics[0])[1]
    const show = (on) => (e) => { e.stopPropagation(); setOpen(on ? street.id : null); document.body.style.cursor = on ? 'pointer' : '' }
    return (
      <group key={street.id} position={[SIGN_X, 0, z]}>
        <group onPointerOver={show(true)} onPointerOut={show(false)}
          onClick={(e) => { e.stopPropagation(); setOpen(open === street.id ? null : street.id) }}>
          {/* a low stone rim with the coloured plaque on top */}
          <mesh geometry={box} scale={[SIGN_W + SIGN_RIM, SIGN_T, SIGN_D + SIGN_RIM]} castShadow receiveShadow>
            <meshStandardMaterial color={STONE} roughness={0.85} />
          </mesh>
          <mesh geometry={plaqueGeo} material={mats[i].face} position-y={SIGN_T + 0.003} />
          <mesh geometry={plaqueGeo} material={mats[i].ghost} position-y={SIGN_T + 0.003} renderOrder={-1} />
        </group>
        {open === street.id && (
          <Html position={notePos} zIndexRange={[30, 0]} pointerEvents="none">
            <div className="sign-tip" style={{ '--row': ROW_COLORS[i] }}>
              <b>{street.title}</b>
              <span>{street.subtitle}</span>
            </div>
          </Html>
        )}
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

/**
 * The plaque's face: the row's colour, a white inset border and the name in big
 * letters. On tall screens the letters are turned a quarter (three short lines
 * stacked along the plaque) so they read from the row's end.
 */
function signTexture(title, color, turned) {
  const c = document.createElement('canvas')
  c.width = 1000; c.height = 600
  const ctx = c.getContext('2d')
  const font = '"Josefin Sans Variable", "Josefin Sans", system-ui, sans-serif'
  const draw = () => {
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.fillStyle = color
    ctx.fillRect(0, 0, c.width, c.height)
    ctx.strokeStyle = 'rgba(255,255,255,0.92)'; ctx.lineWidth = 12
    ctx.strokeRect(30, 30, c.width - 60, c.height - 60)
    // the writing area: the plaque as is, or turned so "up" points along the plaque
    const [w, h] = turned ? [c.height, c.width] : [c.width, c.height]
    ctx.translate(c.width / 2, c.height / 2)
    if (turned) ctx.rotate(-Math.PI / 2)
    ctx.fillStyle = '#ffffff'
    ctx.textAlign = 'center'
    const words = title.toUpperCase()
    let size = turned ? 160 : 190
    ctx.font = `700 ${size}px ${font}`
    const lines = turned ? words.split(' ') : halves(ctx, words)
    const fits = () => Math.max(...lines.map((l) => ctx.measureText(l).width)) <= w - 130 && lines.length * size * 1.02 <= h - 110
    while (!fits() && size > 30) { size -= 4; ctx.font = `700 ${size}px ${font}` }
    const gap = size * 1.02
    const first = -(gap * (lines.length - 1)) / 2 + size * 0.36
    lines.forEach((l, k) => ctx.fillText(l, 0, first + k * gap))
  }
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 16 // stays sharp when seen at a low angle
  draw()
  document.fonts?.load(`700 100px ${font}`).then(() => { draw(); tex.needsUpdate = true })
  return tex
}

/**
 * Coloured paving under each row of towers (blue for revenue, green for cash),
 * so you can tell the rows apart at a glance. It is solid ground, a little
 * softer in colour than the towers' own blocks, which stand on it.
 */
function RowPaving() {
  return STREETS.map((street, i) => {
    const first = lot(street.metrics[0]), last = lot(street.metrics.at(-1))
    return (
      <mesh key={street.id} geometry={box} position={[(first[0] + last[0]) / 2, 0, first[1]]}
        scale={[last[0] - first[0] + LOT + 0.36, 0.03, LOT + 0.44]} receiveShadow>
        <meshStandardMaterial color={ROW_PAVING[i]} roughness={0.9} />
      </mesh>
    )
  })
}
/** The block in the row's colour that each tower stands on (part of the district, so it stays put while towers come and go). */
function Lots() {
  const items = useMemo(() => STREETS.flatMap((street, i) => street.metrics.map((m) => {
    const [x, z] = lot(m)
    return { p: [x, 0, z], s: [LOT, 0.05, LOT], color: ROW_TINTS[i] }
  })), [])
  return (
    <Many geometry={box} items={items} receiveShadow>
      <meshStandardMaterial roughness={0.6} />
    </Many>
  )
}
const ROW_PAVING = ROW_TINTS.map((c) => '#' + new THREE.Color(c).lerp(new THREE.Color('#d9d3c7'), 0.35).getHexString())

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
