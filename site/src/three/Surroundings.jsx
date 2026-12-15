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
import { roadTexture } from './textures'
import { facingFor, lot, SPACING } from './layout'
import { ROW_COLORS, ROW_TINTS, SCENE, STREETS } from '../theme'

export default function Surroundings({ low, reduce, portrait, district }) {
  const center = district.center
  return (
    <group>
      <group position={[center[0], 0, center[1]]}>
        <District />
        <Roads />
        <Lamps />
        <DistrictGreen low={low} reduce={reduce} active />
        <RowSigns portrait={portrait} />
        <RowGlow />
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

/** The money district: sidewalks, stone paving either side of the avenue, and lawns along its edges. */
function District() {
  const slabs = useMemo(() => {
    const list = [
      // the sidewalk ring beyond the ring road (one slab underneath it all)
      { p: [0, 0, 0], s: [(OUTER + WALK) * 2, 0.03, (OUTERZ + WALK) * 2], color: SCENE.pavement },
      // paving either side of the avenue
      ...[-1, 1].map((side) => ({ p: [0, 0.006, side * (AVE + (BZ - AVE) / 2)], s: [BX * 2, 0.03, BZ - AVE], color: SCENE.plaza })),
      // lawns: along each outer edge, and at both ends of each row
      ...[-1, 1].map((side) => ({ p: [0, 0.012, side * (BZ - 0.3)], s: [BX * 2 - 0.2, 0.03, 0.5], color: SCENE.grass })),
      ...[-1, 1].flatMap((sx) => [-1, 1].map((sz) => ({ p: [sx * 5.62, 0.012, sz * 1.55], s: [1.0, 0.03, 1.8], color: SCENE.grass }))),
    ]
    return list
  }, [])
  return (
    <Many geometry={box} items={slabs} receiveShadow>
      <meshStandardMaterial roughness={0.95} />
    </Many>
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
      [0, 0, AVE * 2, BX * 2, true],
    ].map(([x, z, w, len, alongX]) => ({ x, z, w, len, alongX, tex: make(len, w) }))
  }, [])
  const stripes = useMemo(() => {
    const list = []
    // across the avenue at both ends, and across the ring road at each corner
    for (const sx of [-1, 1]) for (let i = 0; i < 5; i++) list.push({ p: [sx * (BX + 0.25), 0.036, -AVE + 0.12 + i * 0.2], s: [0.32, 0.004, 0.09] })
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let i = 0; i < 6; i++) {
      list.push({ p: [sx * (BX - 0.35), 0.036, sz * (BZ + 0.12 + i * 0.2)], s: [0.4, 0.004, 0.09] })
    }
    return list
  }, [])
  return (
    <group>
      {roads.map((r, i) => (
        <mesh key={i} position={[r.x, 0.034, r.z]} rotation={[-Math.PI / 2, 0, r.alongX ? Math.PI / 2 : 0]} receiveShadow>
          <planeGeometry args={[r.w, r.len]} />
          <meshStandardMaterial map={r.tex} roughness={0.92} />
        </mesh>
      ))}
      <Many geometry={box} items={stripes}>
        <meshStandardMaterial color="#ece6d6" roughness={0.8} />
      </Many>
    </group>
  )
}

/**
 * The two row names, "Where revenue goes" and "Where cash goes", on signs
 * floating above the end of each row nearest the camera, facing the way the
 * camera starts out. They float above the trees, and where a tower stands in
 * front of one, it shows faintly through (like the flags), so you can always
 * tell what each row is.
 */
const SIGN_W = 2.7, SIGN_H = 1.12
const signGeo = new THREE.PlaneGeometry(SIGN_W, SIGN_H)
const signSpot = (i, portrait) => {
  const z = lot(STREETS[i].metrics[0])[1]
  // both signs line up past the end of the longer row; the cash sign sits half a
  // tower further back, so the two never cover each other
  const end = Math.max(...STREETS.map((s) => lot(s.metrics.at(-1))[0])) - (i === 1 ? SPACING / 2 : 0)
  // on wide screens the back row's sign floats higher, so the two don't overlap;
  // on tall screens they move in towards the avenue, so neither runs off the side,
  // and the farther one floats higher
  return portrait ? [end + 1.3, z * 0.25, z < 0 ? 1.15 : 2.05] : [end + 1.6, z, z < 0 ? 2.35 : 1.45]
}

function RowSigns({ portrait }) {
  const mats = useMemo(() => STREETS.map((street, i) => {
    const t = signTexture(street.title, street.subtitle, ROW_COLORS[i])
    return {
      face: new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false }),
      ghost: new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.45, depthWrite: false, depthFunc: THREE.GreaterDepth, toneMapped: false, fog: false }),
    }
  }), [])
  const facing = facingFor(portrait)
  return STREETS.map((street, i) => {
    const [x, z, y] = signSpot(i, portrait)
    return (
      <group key={street.id} position={[x, y, z]} rotation-y={facing} scale={portrait ? 0.86 : 1}>
        {/* front and back (the back is turned round, so its writing reads the right way too) */}
        {[0, Math.PI].map((turn) => (
          <group key={turn} rotation-y={turn}>
            <mesh geometry={signGeo} material={mats[i].face} />
            <mesh geometry={signGeo} material={mats[i].ghost} renderOrder={-1} />
          </group>
        ))}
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
  c.width = 1080; c.height = 448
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
    ctx.globalAlpha = 0.88
    ctx.fillStyle = color
    ctx.beginPath(); ctx.roundRect(8, 8, c.width - 16, c.height - 16, 44); ctx.fill()
    ctx.globalAlpha = 1
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 8
    ctx.beginPath(); ctx.roundRect(8, 8, c.width - 16, c.height - 16, 44); ctx.stroke()
    ctx.fillStyle = '#ffffff'
    ctx.textAlign = 'center'
    const t = title.toUpperCase()
    const ts = fit(t, 700, 128)
    const titleBase = 70 + ts * 0.82
    ctx.fillText(t, c.width / 2, titleBase)
    // the explanation, on up to two lines, big enough to read
    ctx.font = `500 70px ${font}`
    const lines = ctx.measureText(subtitle).width > room ? halves(ctx, subtitle) : [subtitle]
    const ss = Math.min(...lines.map((l) => fit(l, 500, 70)))
    ctx.font = `500 ${ss}px ${font}`
    lines.forEach((l, k) => ctx.fillText(l, c.width / 2, titleBase + 40 + ss * (0.85 + k * 1.12)))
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
      <mesh key={street.id} rotation-x={-Math.PI / 2} position={[(first[0] + last[0]) / 2, 0.042, first[1]]}>
        <planeGeometry args={[last[0] - first[0] + 2.4, 2.5]} />
        <meshBasicMaterial color={ROW_TINTS[i]} alphaMap={shape} transparent opacity={0.7} depthWrite={false} toneMapped={false} />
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
    for (let z = -BZ + 0.9; z <= BZ - 0.8; z += 2.2) for (const sx of [-1, 1]) spots.push([sx * (BX - 0.08), z, sx > 0 ? Math.PI / 2 : -Math.PI / 2])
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
