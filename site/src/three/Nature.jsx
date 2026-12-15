// Everything green: three kinds of tree (leafy broadleaf, conifer and palm),
// the park belt that rings each district's money towers with its footpath,
// fountain and pond, and the trees out in the parks and streets beyond.

import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import Many from './Many'
import {
  BOARDWALK, BX, BZ, coastLine, farLayout, GREEN_X, GREEN_Z, OUTER, OUTERZ, ribbonGeometry, roundedRect,
  SAND, spotsAlong, STATION_X, WALK,
} from './cityPlan'
import { seeded } from './textures'
import { HILL_FOOT, HILL_TOP } from './hill'
import { HILL } from './layout'
import { SCENE } from '../theme'

// ---------- tree shapes (made once) ----------

/** A lumpy ball of leaves: a sphere pushed in and out a little, smooth-shaded. */
function leafBlob() {
  let g = new THREE.IcosahedronGeometry(1, 2)
  g.deleteAttribute('normal')
  g.deleteAttribute('uv')
  g = mergeVertices(g)
  const p = g.attributes.position, v = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    const bump = 1 + 0.14 * Math.sin(v.x * 4.1 + 1.3) * Math.sin(v.y * 3.7 + 0.4) * Math.sin(v.z * 4.4 + 2.1) + 0.06 * Math.sin(v.x * 9 + v.z * 7)
    v.multiplyScalar(bump)
    if (v.y < -0.35) v.y = -0.35 + (v.y + 0.35) * 0.4 // flatter underneath, like a real canopy
    p.setXYZ(i, v.x, v.y, v.z)
  }
  g.computeVertexNormals()
  return g
}

/** A palm trunk with a gentle curve. */
function palmTrunk() {
  const g = new THREE.CylinderGeometry(0.011, 0.02, 0.55, 6, 8).translate(0, 0.275, 0)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i) / 0.55
    p.setX(i, p.getX(i) + 0.16 * t * t)
  }
  g.computeVertexNormals()
  return g
}
const PALM_TOP = [0.16, 0.55]

/** One drooping palm frond, from the crown outwards along +x. */
function palmFrond() {
  const g = new THREE.PlaneGeometry(1, 0.2, 8, 2).rotateX(-Math.PI / 2).translate(0.5, 0, 0)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i)
    p.setZ(i, p.getZ(i) * Math.pow(Math.sin(Math.PI * Math.min(u * 0.9 + 0.08, 1)), 0.7))
    p.setY(i, -0.5 * u * u + Math.abs(p.getZ(i)) * 0.4) // droops, and folds up a little along the middle
  }
  g.scale(0.3, 0.3, 0.3)
  g.computeVertexNormals()
  return g
}

const geo = {
  trunk: new THREE.CylinderGeometry(0.4, 0.7, 1, 6).translate(0, 0.5, 0),
  blob: leafBlob(),
  cone: new THREE.ConeGeometry(1, 1, 8).translate(0, 0.5, 0),
  palmTrunk: palmTrunk(),
  frond: palmFrond(),
}

const LEAF = ['#58753c', '#64813f', '#6f8c44', '#4f6c37', '#7a9147', '#5e7a3e', '#86984a']
const PINE = ['#38563a', '#41603d', '#2f4b33', '#4a6a42']
const FROND = ['#5a8a3c', '#4c7a35', '#6a9444']

/** Turns a list of tree spots into the instances for each part. */
function buildTrees(spots, seed) {
  const rand = seeded(seed)
  const pick = (list) => list[Math.floor(rand() * list.length)]
  const out = { trunks: [], blobs: [], cones: [], palms: [], fronds: [] }
  for (const t of spots) {
    const s = t.s * (0.85 + rand() * 0.3)
    const turn = rand() * 6.28
    if (t.kind === 'palm') {
      out.palms.push({ p: [t.x, (t.y ?? 0) + 0.02, t.z], r: turn, s })
      const tx = t.x + Math.cos(turn) * PALM_TOP[0] * s, tz = t.z - Math.sin(turn) * PALM_TOP[0] * s
      for (let i = 0; i < 8; i++) {
        out.fronds.push({ p: [tx, (t.y ?? 0) + 0.02 + PALM_TOP[1] * s, tz], r: [0, (i / 8) * 6.28 + rand() * 0.4, 0.2 + rand() * 0.35], s: s * (0.85 + rand() * 0.3), color: pick(FROND) })
      }
    } else if (t.kind === 'conifer') {
      out.trunks.push({ p: [t.x, (t.y ?? 0) + 0.02, t.z], s: [0.022 * s, 0.12 * s, 0.022 * s] })
      const c = pick(PINE)
      out.cones.push({ p: [t.x, (t.y ?? 0) + 0.02 + 0.07 * s, t.z], r: turn, s: [0.12 * s, 0.26 * s, 0.12 * s], color: c })
      out.cones.push({ p: [t.x, (t.y ?? 0) + 0.02 + 0.2 * s, t.z], r: turn, s: [0.085 * s, 0.22 * s, 0.085 * s], color: c })
    } else {
      out.trunks.push({ p: [t.x, (t.y ?? 0) + 0.02, t.z], s: [0.025 * s, 0.2 * s, 0.025 * s] })
      const base = new THREE.Color(pick(LEAF))
      const blob = (dx, dy, dz, r, shade) => out.blobs.push({
        p: [t.x + dx * s, (t.y ?? 0) + 0.02 + dy * s, t.z + dz * s], r: rand() * 6.28,
        s: [r * s, r * s * 0.92, r * s], color: base.clone().multiplyScalar(shade).getStyle(),
      })
      blob(0, 0.27, 0, 0.15, 1)
      blob(Math.cos(turn) * 0.08, 0.23, Math.sin(turn) * 0.08, 0.11, 0.9)
      blob(-Math.cos(turn) * 0.07, 0.25, -Math.sin(turn) * 0.06, 0.1, 1.1)
      blob(0.01, 0.37, -0.01, 0.09, 1.18) // the sunlit top
    }
  }
  return out
}

export function Trees({ spots, castShadow, seed }) {
  const parts = useMemo(() => buildTrees(spots, seed), [spots, seed])
  return (
    <group>
      <Many geometry={geo.trunk} items={parts.trunks} castShadow={castShadow}>
        <meshStandardMaterial color="#5b4634" roughness={1} />
      </Many>
      <Many geometry={geo.blob} items={parts.blobs} castShadow={castShadow} receiveShadow>
        <meshStandardMaterial roughness={0.92} />
      </Many>
      <Many geometry={geo.cone} items={parts.cones} castShadow={castShadow} receiveShadow>
        <meshStandardMaterial roughness={0.95} flatShading />
      </Many>
      <Many geometry={geo.palmTrunk} items={parts.palms} castShadow={castShadow}>
        <meshStandardMaterial color="#8a6f52" roughness={1} />
      </Many>
      <Many geometry={geo.frond} items={parts.fronds} castShadow={castShadow}>
        <meshStandardMaterial roughness={0.85} side={THREE.DoubleSide} />
      </Many>
    </group>
  )
}

// ---------- where the trees go ----------

const FOUNTAIN = [9.95, 0], POND = [-10.36, 0] // the pool sits beside the footpath (which runs at x = -9.6)
const BELT_PATH = roundedRect(9.6, 5.75, 0.9, 6)

/** Trees in and around a district's own blocks (the same in every district; positions relative to its centre). */
function localSpots(low) {
  const rand = seeded(21)
  const list = []
  const add = (x, z, kind = 'broadleaf', s = 1, y = 0) => list.push({ x, z, kind, s, y })
  // a few trees on the hill's banks: along the back, and round the corners
  // (none along the front bank, so nothing stands in front of the towers)
  const [tx, tz] = HILL_TOP, [fx, fz] = HILL_FOOT
  const bankY = (t) => HILL * (1 - t) // t: 0 at the top edge, 1 at the foot
  for (let x = -fx + 0.5; x <= fx - 0.4; x += 1.5) add(x, -(tz + (fz - tz) * 0.55), 'broadleaf', 0.8, bankY(0.55))
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    add(sx * (tx + (fx - tx) * 0.5), sz * (tz - 0.6), 'conifer', 0.8, bankY(0.5))
    add(sx * (fx - 0.3), sz * (fz - 0.25), 'broadleaf', 0.8, bankY(0.8))
  }
  // the park belt: both sides of its footpath, plus clumps on the wide sides
  const clear = (x, z) =>
    Math.hypot(x - FOUNTAIN[0], z - FOUNTAIN[1]) > 1.0 &&
    !(Math.abs(x - POND[0]) < 0.75 && Math.abs(z - POND[1]) < 2.55) &&
    !(Math.abs(x - STATION_X) < 1.7 && z > GREEN_Z - 1.4) &&
    Math.abs(x) < GREEN_X - 0.2 && Math.abs(z) < GREEN_Z - 0.2 &&
    (Math.abs(x) > OUTER + WALK + 0.15 || Math.abs(z) > OUTERZ + WALK + 0.15)
  const ring = BELT_PATH
  for (const [x, z, h] of spotsAlong([...ring, ring[0]], low ? 1.6 : 1.05)) {
    for (const side of [-0.42, 0.42]) {
      const tx = x + Math.sin(h) * side, tz = z + Math.cos(h) * side
      if (clear(tx, tz)) add(tx, tz, rand() < 0.22 ? 'conifer' : 'broadleaf', 1 + rand() * 0.25)
    }
  }
  for (let i = 0; i < (low ? 8 : 22); i++) {
    const sx = rand() < 0.5 ? -1 : 1
    const x = sx * (OUTER + WALK + 0.35 + rand() * (GREEN_X - OUTER - WALK - 0.6)), z = (rand() - 0.5) * 2 * (GREEN_Z - 0.4)
    if (clear(x, z) && Math.abs(Math.abs(x) - 9.6) > 0.3) add(x, z, rand() < 0.3 ? 'conifer' : 'broadleaf', 1.1 + rand() * 0.4)
  }
  return list
}

/** Trees out in the wider city near a district: parks, courtyards, streets, and palms along the boardwalk. */
function islandSpots(low, centers) {
  const near = (t, r) => centers.some(([x, z]) => Math.hypot(t.x - x, t.z - z) < r)
  const list = farLayout(low, centers).trees.filter((t) => near(t, t.street ? 38 : 52))
  for (const [x, z] of spotsAlong(coastLine(SAND + BOARDWALK + 0.22, 110), low ? 2.2 : 1.4, 0.5)) {
    if (near({ x, z }, 50)) list.push({ x, z, kind: 'palm', s: 1.05 })
  }
  return list
}

// ---------- the park belt ----------

const boxGeo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0)
const pathGeo = ribbonGeometry([...BELT_PATH, BELT_PATH[0]], -0.12, 0.12, 0.012)

function ParkBelt({ reduce }) {
  const jet = useRef()
  useFrame(({ clock }) => {
    if (jet.current && !reduce) jet.current.scale.y = 1 + Math.sin(clock.elapsedTime * 3.1) * 0.08 + Math.sin(clock.elapsedTime * 7.3) * 0.04
  })
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position-y={0.002} receiveShadow>
        <planeGeometry args={[GREEN_X * 2, GREEN_Z * 2]} />
        <meshStandardMaterial color={SCENE.grass} roughness={1} />
      </mesh>
      <mesh geometry={pathGeo} receiveShadow>
        <meshStandardMaterial color="#d9cdb4" roughness={0.95} />
      </mesh>
      {/* fountain plaza */}
      <group position={[FOUNTAIN[0], 0, FOUNTAIN[1]]}>
        <mesh rotation-x={-Math.PI / 2} position-y={0.014} receiveShadow>
          <circleGeometry args={[0.72, 40]} />
          <meshStandardMaterial color="#d6ccb9" roughness={0.9} />
        </mesh>
        <mesh position-y={0.04} castShadow receiveShadow>
          <cylinderGeometry args={[0.55, 0.58, 0.07, 32]} />
          <meshStandardMaterial color="#cfc6b6" roughness={0.8} />
        </mesh>
        <mesh position-y={0.076} rotation-x={-Math.PI / 2}>
          <circleGeometry args={[0.5, 32]} />
          <meshStandardMaterial color="#3d8ea3" roughness={0.08} metalness={0.1} />
        </mesh>
        <mesh position-y={0.12} castShadow>
          <cylinderGeometry args={[0.07, 0.11, 0.1, 16]} />
          <meshStandardMaterial color="#cfc6b6" roughness={0.8} />
        </mesh>
        <mesh ref={jet} position-y={0.17}>
          <coneGeometry args={[0.08, 0.32, 16, 1, true]} />
          <meshStandardMaterial color="#ffffff" transparent opacity={0.55} roughness={0.2} side={THREE.DoubleSide} />
        </mesh>
      </group>
      {/* a long reflecting pool beside the footpath, with a stone rim */}
      <group position={[POND[0], 0, POND[1]]}>
        <mesh geometry={boxGeo} position-y={0.004} scale={[1.12, 0.05, 4.7]} receiveShadow>
          <meshStandardMaterial color="#d3cab8" roughness={0.9} />
        </mesh>
        <mesh rotation-x={-Math.PI / 2} position-y={0.058} receiveShadow>
          <planeGeometry args={[0.92, 4.5]} />
          <meshStandardMaterial color="#3a7f8e" roughness={0.08} metalness={0.1} />
        </mesh>
      </group>
    </group>
  )
}

/** A district's own greenery: the park belt and its trees. Only the district you are in casts shadows. */
export function DistrictGreen({ low, reduce, active }) {
  const spots = useMemo(() => localSpots(low), [low])
  return (
    <group>
      <ParkBelt reduce={reduce || !active} />
      <Trees spots={spots} castShadow={active} seed={1} />
    </group>
  )
}

/** The trees of the wider city around the district you are in (and the one you are leaving, during a flight). */
export function IslandTrees({ low, centers }) {
  const spots = useMemo(() => islandSpots(low, centers), [low, centers])
  return <Trees spots={spots} seed={2} />
}
