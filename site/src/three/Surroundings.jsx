// Everything around the money towers, to make it feel like a real city on a
// sunny afternoon: roads with lane markings, sidewalks, street lamps, trees,
// cars driving round the block, people walking, stone street signs, and blocks
// of ordinary buildings fading into the haze.
//
// All the repeated things (trees, cars, people, lamps, far buildings) are
// "instanced": one shape drawn many times in a single go, which keeps it fast
// on phones.

import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { backgroundFacade, roadTexture, seeded, streetSignTexture } from './textures'
import { SCENE, STREETS } from '../theme'
import { lot, SPACING } from './layout'

// The central block (where the money towers stand) and the ring road around it.
export const BX = 6.2, BZ = 3.1   // half-size of the central block
const RW = 1.3                    // ring road width
const AVE = 0.55                  // half-width of the avenue between the two rows
const OUTER = BX + RW, OUTERZ = BZ + RW

const box = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0)

export default function Surroundings({ low, reduce, portrait, accent }) {
  return (
    <group>
      <Ground />
      <Roads />
      <Signs portrait={portrait} accent={accent} />
      <Lamps />
      <Trees low={low} />
      <FarCity low={low} />
      {!reduce && <Cars low={low} />}
      {!reduce && <People low={low} />}
    </group>
  )
}

/** Land, sidewalks and plazas. */
function Ground() {
  return (
    <group>
      {/* the wider city's streets, then land, fading into the haze */}
      <mesh rotation-x={-Math.PI / 2} position-y={-0.02} receiveShadow>
        <circleGeometry args={[160, 48]} />
        <meshStandardMaterial color="#8f8a82" roughness={1} />
      </mesh>
      {/* the central block's pavement, either side of the avenue */}
      {[-1, 1].map((side) => (
        <mesh key={side} geometry={box} position={[0, 0, side * (AVE + (BZ - AVE) / 2)]} scale={[BX * 2, 0.03, BZ - AVE]} receiveShadow>
          <meshStandardMaterial color={SCENE.pavement} roughness={0.95} />
        </mesh>
      ))}
      {/* outer sidewalk ring beyond the ring road */}
      {[
        [0, OUTERZ + 0.35, (OUTER + 0.7) * 2, 0.7],
        [0, -OUTERZ - 0.35, (OUTER + 0.7) * 2, 0.7],
        [OUTER + 0.35, 0, 0.7, OUTERZ * 2],
        [-OUTER - 0.35, 0, 0.7, OUTERZ * 2],
      ].map(([x, z, w, d], i) => (
        <mesh key={i} geometry={box} position={[x, 0, z]} scale={[w, 0.03, d]} receiveShadow>
          <meshStandardMaterial color={SCENE.pavement} roughness={0.95} />
        </mesh>
      ))}
    </group>
  )
}

/** Asphalt with dashed centre lines: the ring road, the avenue, and zebra crossings. */
function Roads() {
  const roads = useMemo(() => {
    const make = (len, width) => {
      const t = roadTexture()
      t.repeat.set(1, len / width)
      return t
    }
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
    for (const sx of [-1, 1]) for (let i = 0; i < 5; i++) list.push([sx * (BX + 0.25), -AVE + 0.12 + i * 0.2])
    return list
  }, [])
  return (
    <group>
      {roads.map((r, i) => (
        <mesh key={i} position={[r.x, 0.004, r.z]} rotation={[-Math.PI / 2, 0, r.alongX ? Math.PI / 2 : 0]} receiveShadow>
          <planeGeometry args={[r.w, r.len]} />
          <meshStandardMaterial map={r.tex} roughness={0.92} />
        </mesh>
      ))}
      {stripes.map(([x, z], i) => (
        <mesh key={i} position={[x, 0.007, z]} rotation-x={-Math.PI / 2}>
          <planeGeometry args={[0.32, 0.09]} />
          <meshStandardMaterial color="#ece6d6" roughness={0.8} />
        </mesh>
      ))}
    </group>
  )
}

/** A low stone sign at each street: "Where revenue goes" and "Where cash goes". */
function Signs({ portrait, accent }) {
  return STREETS.map((street) => {
    const first = lot(street.metrics[0]), last = lot(street.metrics.at(-1))
    // Wide screens: in front of the row. Tall screens: at the near end of the row.
    const pos = portrait ? [last[0] + SPACING * 0.95, 0, first[1]] : [0, 0, first[1] + (first[1] < 0 ? 0.92 : 0.95)]
    return <StreetSign key={street.id} title={street.title} subtitle={street.subtitle} accent={accent} position={pos} rotationY={portrait ? Math.PI / 2 : 0} />
  })
}

function StreetSign({ title, subtitle, accent, position, rotationY }) {
  const mats = useMemo(() => {
    const face = new THREE.MeshStandardMaterial({ map: streetSignTexture(title, subtitle, accent), roughness: 0.8 })
    const stone = new THREE.MeshStandardMaterial({ color: '#ddd6c8', roughness: 0.85 })
    return [stone, stone, stone, stone, face, face]
  }, [title, subtitle, accent])
  return (
    <group position={position} rotation-y={rotationY}>
      <mesh geometry={box} scale={[2.62, 0.05, 0.24]} castShadow receiveShadow>
        <meshStandardMaterial color="#bfb6a6" roughness={0.9} />
      </mesh>
      <mesh geometry={box} material={mats} position-y={0.05} scale={[2.5, 0.5, 0.14]} castShadow receiveShadow />
    </group>
  )
}

/** Instanced helper: places every copy (and sets its colour) once, after the mesh exists. */
function useInstances(ref, items, apply) {
  useLayoutEffect(() => {
    const m = ref.current
    if (!m) return
    const d = new THREE.Object3D(), c = new THREE.Color()
    items.forEach((it, i) => {
      apply(d, it, c)
      d.updateMatrix()
      m.setMatrixAt(i, d.matrix)
      if (it.color) m.setColorAt(i, c.set(it.color))
    })
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
    m.computeBoundingSphere()
  }, [ref, items, apply])
}

/** Street lamps along the ring road. */
function Lamps() {
  const poles = useRef(), heads = useRef()
  const items = useMemo(() => {
    const list = []
    for (let x = -BX + 0.6; x <= BX - 0.5; x += 2.2) for (const sz of [-1, 1]) list.push({ x, z: sz * (BZ - 0.1), r: sz > 0 ? 0 : Math.PI })
    for (let z = -BZ + 0.9; z <= BZ - 0.8; z += 2.2) for (const sx of [-1, 1]) list.push({ x: sx * (BX - 0.1), z, r: sx > 0 ? Math.PI / 2 : -Math.PI / 2 })
    return list
  }, [])
  useInstances(poles, items, (d, it) => { d.position.set(it.x, 0, it.z); d.rotation.set(0, it.r, 0); d.scale.set(0.022, 0.36, 0.022) })
  useInstances(heads, items, (d, it) => {
    d.position.set(it.x + Math.sin(it.r) * 0.07, 0.35, it.z + Math.cos(it.r) * 0.07)
    d.rotation.set(0, it.r, 0)
    d.scale.set(0.05, 0.022, 0.13)
  })
  return (
    <group>
      <instancedMesh ref={poles} args={[box, null, items.length]} castShadow>
        <meshStandardMaterial color="#3c3d3f" roughness={0.5} metalness={0.6} />
      </instancedMesh>
      <instancedMesh ref={heads} args={[box, null, items.length]} castShadow>
        <meshStandardMaterial color="#2f3032" emissive="#ffd9a0" emissiveIntensity={0.25} roughness={0.4} />
      </instancedMesh>
    </group>
  )
}

const trunkGeo = new THREE.CylinderGeometry(0.012, 0.018, 1, 6).translate(0, 0.5, 0)
const leafGeo = new THREE.IcosahedronGeometry(1, 1)
const GREENS = ['#5f7d43', '#6f8a4a', '#7e9a52', '#58733d', '#8a9a4c', '#6a8550']

/** Street trees around the block, and clumps of trees in the parks further out. */
function Trees({ low }) {
  const trunks = useRef(), crowns = useRef()
  const items = useMemo(() => {
    const rand = seeded(21)
    const list = []
    const add = (x, z, s = 1) => list.push({ x, z, s: s * (0.8 + rand() * 0.45), color: GREENS[Math.floor(rand() * GREENS.length)], r: rand() * 6 })
    // outer edge of the block (skipping where the street signs stand)
    for (let x = -BX + 0.4; x <= BX - 0.4; x += 0.95) {
      add(x, -BZ + 0.3)
      if (Math.abs(x) > 1.6) add(x, BZ - 0.3)
    }
    for (let z = -BZ + 1.2; z <= BZ - 1.2; z += 0.95) { add(-BX + 0.3, z); add(BX - 0.3, z) }
    // along the avenue, between the towers
    for (const row of STREETS) {
      const z = lot(row.metrics[0])[1]
      for (let i = 0; i < row.metrics.length - 1; i++) {
        const x = (lot(row.metrics[i])[0] + lot(row.metrics[i + 1])[0]) / 2
        if (z < 0 && Math.abs(x) < 1.5) continue // room for the street sign
        add(x, z + (z < 0 ? 0.95 : -0.95) * 0.85, 0.85)
      }
    }
    // parks further out
    const far = farLayout(low)
    for (const b of far.blocks.filter((b) => b.park)) {
      for (let i = 0; i < (low ? 6 : 14); i++) add(b.x + (rand() - 0.5) * 3.2, b.z + (rand() - 0.5) * 3.2, 1.5)
    }
    for (const [x, z] of far.trees) add(x, z, 1.3)
    return list
  }, [low])
  useInstances(trunks, items, (d, it) => { d.position.set(it.x, 0.02, it.z); d.rotation.set(0, 0, 0); d.scale.set(it.s, 0.16 * it.s, it.s) })
  useInstances(crowns, items, (d, it, c) => {
    d.position.set(it.x, 0.02 + 0.22 * it.s, it.z)
    d.rotation.set(0, it.r, 0)
    d.scale.set(0.13 * it.s, 0.15 * it.s, 0.13 * it.s)
    c.set(it.color)
  })
  return (
    <group>
      <instancedMesh ref={trunks} args={[trunkGeo, null, items.length]} castShadow>
        <meshStandardMaterial color="#5a4632" roughness={1} />
      </instancedMesh>
      <instancedMesh ref={crowns} args={[leafGeo, null, items.length]} castShadow receiveShadow>
        <meshStandardMaterial roughness={0.95} flatShading />
      </instancedMesh>
    </group>
  )
}

/** The blocks around the centre: which are parks, where the low-rise buildings and trees go. */
const farCache = new Map()
function farLayout(low) {
  if (farCache.has(low)) return farCache.get(low)
  const result = (() => {
    const rand = seeded(33)
    const buildings = [], blocks = [], blockTrees = []
    const step = 4.6, size = 3.6
    const parks = new Set(['-3,-2', '3,2', '-3,2', '3,-2', '0,-3', '-1,3', '5,0', '-5,0'])
    for (let gx = -6; gx <= 6; gx++) for (let gz = -5; gz <= 5; gz++) {
      const cx = gx * step, cz = gz * step
      if (Math.abs(cx) - size / 2 < OUTER + 0.9 && Math.abs(cz) - size / 2 < OUTERZ + 0.9) continue // the central block
      const far = Math.hypot(cx, cz)
      if (far > (low ? 26 : 32)) continue
      blocks.push({ x: cx, z: cz, park: parks.has(`${gx},${gz}`) })
      if (parks.has(`${gx},${gz}`)) continue
      const n = 1 + Math.floor(rand() * 3)
      for (let i = 0; i < n; i++) {
        const w = 0.8 + rand() * 0.9, d = 0.8 + rand() * 0.9
        // low-rise: offices and flats that never compete with the money towers
        const h = (0.22 + rand() * 0.6) * (rand() < 0.15 ? 2 : 1)
        const tone = 0.9 + rand() * 0.18
        buildings.push({
          x: cx + (rand() - 0.5) * (size - w), z: cz + (rand() - 0.5) * (size - d), w, d, h,
          color: new THREE.Color(['#e8d9c0', '#dccbb0', '#d9d4cb', '#e4c9a8'][Math.floor(rand() * 4)]).multiplyScalar(tone).getStyle(),
        })
      }
      // a few trees on every block
      for (let i = 0; i < (low ? 1 : 3); i++) blockTrees.push([cx + (rand() - 0.5) * size, cz + (rand() - 0.5) * size])
    }
    return { buildings, blocks, trees: blockTrees }
  })()
  farCache.set(low, result)
  return result
}

/** Blocks of ordinary offices and flats all around, lower than the money towers. */
function FarCity({ low }) {
  const ref = useRef(), pads = useRef()
  const { buildings, blocks } = useMemo(() => farLayout(low), [low])
  const tex = useMemo(() => { const t = backgroundFacade(); t.repeat.set(1, 2); return t }, [])
  useInstances(ref, buildings, (d, b, c) => { d.position.set(b.x, 0, b.z); d.rotation.set(0, 0, 0); d.scale.set(b.w, b.h, b.d); c.set(b.color) })
  useInstances(pads, blocks, (d, b) => { d.position.set(b.x, -0.01, b.z); d.rotation.set(0, 0, 0); d.scale.set(3.6, 0.03, 3.6) })
  return (
    <group>
      <instancedMesh ref={pads} args={[box, null, blocks.length]} receiveShadow>
        <meshStandardMaterial color={SCENE.pavement} roughness={1} />
      </instancedMesh>
      {blocks.filter((b) => b.park).map((b, i) => (
        <mesh key={i} position={[b.x, 0.025, b.z]} rotation-x={-Math.PI / 2} receiveShadow>
          <planeGeometry args={[3.3, 3.3]} />
          <meshStandardMaterial color={SCENE.grass} roughness={1} />
        </mesh>
      ))}
      <instancedMesh ref={ref} args={[box, null, buildings.length]} receiveShadow>
        <meshStandardMaterial map={tex} roughness={0.8} />
      </instancedMesh>
    </group>
  )
}

/** A point on a rectangle loop, and which way along it points. */
function onLoop(hx, hz, s, out) {
  const perim = 4 * (hx + hz)
  let t = ((s % perim) + perim) % perim
  if (t < 2 * hx) { out.set(-hx + t, hz, 0); return 0 }
  t -= 2 * hx
  if (t < 2 * hz) { out.set(hx, hz - t, 0); return Math.PI / 2 }
  t -= 2 * hz
  if (t < 2 * hx) { out.set(hx - t, -hz, 0); return Math.PI }
  t -= 2 * hx
  out.set(-hx, -hz + t, 0)
  return -Math.PI / 2
}

const CAR_COLORS = ['#f2f2f0', '#1d1e20', '#9fa4a8', '#5d6266', '#22324a', '#8c1c1c', '#e8e4da', '#3b4a3a', '#2a2a2c', '#b8bcc0']
const bodyGeo = new THREE.BoxGeometry(0.26, 0.06, 0.12).translate(0, 0.045, 0)
const cabinGeo = new THREE.BoxGeometry(0.14, 0.05, 0.105).translate(-0.01, 0.1, 0)

/** Cars going round the ring road (both ways) and along the avenue. */
function Cars({ low }) {
  const bodies = useRef(), cabins = useRef()
  const cars = useMemo(() => {
    const rand = seeded(44)
    const lanes = [
      { loop: [BX + 0.36, BZ + 0.36], dir: 1, n: low ? 5 : 9, speed: 0.75 },
      { loop: [OUTER - 0.36, OUTERZ - 0.36], dir: -1, n: low ? 5 : 10, speed: 0.85 },
      { line: AVE * 0.48, dir: 1, n: low ? 2 : 3, speed: 0.6 },
      { line: -AVE * 0.48, dir: -1, n: low ? 2 : 3, speed: 0.65 },
    ]
    const list = []
    for (const lane of lanes) {
      const len = lane.loop ? 4 * (lane.loop[0] + lane.loop[1]) : 2 * (BX + RW / 2)
      for (let i = 0; i < lane.n; i++) {
        list.push({ ...lane, s0: (i / lane.n) * len + rand() * 0.6, color: CAR_COLORS[Math.floor(rand() * CAR_COLORS.length)] })
      }
    }
    return list
  }, [low])

  useInstances(bodies, cars, (d, c, col) => { d.scale.setScalar(0); col.set(c.color) })
  const d = useMemo(() => new THREE.Object3D(), [])
  const p = useMemo(() => new THREE.Vector3(), [])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (!bodies.current || !cabins.current) return
    cars.forEach((c, i) => {
      const s = c.s0 + t * c.speed * c.dir
      let heading, scale = 1
      if (c.loop) {
        heading = onLoop(c.loop[0], c.loop[1], c.dir > 0 ? s : -s, p)
        if (c.dir < 0) heading += Math.PI
        d.position.set(p.x, 0.005, p.y)
      } else {
        const half = BX + RW / 2, len = 2 * half
        const u = ((s % len) + len) % len
        d.position.set(c.dir > 0 ? -half + u : half - u, 0.005, c.line)
        heading = c.dir > 0 ? 0 : Math.PI
        scale = Math.min(u / 0.4, (len - u) / 0.4, 1) // pull in and out at the ends of the avenue
      }
      d.rotation.set(0, heading, 0)
      d.scale.setScalar(Math.max(scale, 0.0001))
      d.updateMatrix()
      bodies.current.setMatrixAt(i, d.matrix)
      cabins.current.setMatrixAt(i, d.matrix)
    })
    bodies.current.instanceMatrix.needsUpdate = true
    cabins.current.instanceMatrix.needsUpdate = true
  })
  return (
    <group>
      <instancedMesh ref={bodies} args={[bodyGeo, null, cars.length]} castShadow frustumCulled={false}>
        <meshStandardMaterial roughness={0.25} metalness={0.5} />
      </instancedMesh>
      <instancedMesh ref={cabins} args={[cabinGeo, null, cars.length]} castShadow frustumCulled={false}>
        <meshStandardMaterial color="#1c232b" roughness={0.1} metalness={0.7} />
      </instancedMesh>
    </group>
  )
}

const CLOTHES = ['#2f3e5a', '#8b3a3a', '#d9cfba', '#3e5c46', '#222222', '#c88a3a', '#6b6f78', '#f0ede6', '#4a3a5e']
const personGeo = new THREE.CapsuleGeometry(0.016, 0.045, 3, 6).translate(0, 0.04, 0)
const headGeo = new THREE.SphereGeometry(0.014, 8, 6).translate(0, 0.088, 0)

/** People strolling along the sidewalks. */
function People({ low }) {
  const bodies = useRef(), heads = useRef()
  const people = useMemo(() => {
    const rand = seeded(55)
    const paths = [
      { loop: [BX - 0.12, BZ - 0.12], n: low ? 8 : 16 },
      { loop: [OUTER + 0.3, OUTERZ + 0.3], n: low ? 8 : 16 },
      { line: AVE + 0.2, n: low ? 4 : 8 },
      { line: -AVE - 0.2, n: low ? 4 : 8 },
    ]
    const list = []
    for (const path of paths) for (let i = 0; i < path.n; i++) {
      list.push({
        ...path, s0: rand() * 40, dir: rand() < 0.5 ? 1 : -1, speed: 0.1 + rand() * 0.07,
        side: (rand() - 0.5) * 0.12, phase: rand() * 6, color: CLOTHES[Math.floor(rand() * CLOTHES.length)],
      })
    }
    return list
  }, [low])
  useInstances(bodies, people, (d, c, col) => { d.scale.setScalar(0); col.set(c.color) })
  const d = useMemo(() => new THREE.Object3D(), [])
  const p = useMemo(() => new THREE.Vector3(), [])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (!bodies.current || !heads.current) return
    people.forEach((c, i) => {
      const s = c.s0 + t * c.speed * c.dir
      let scale = 1
      if (c.loop) {
        const heading = onLoop(c.loop[0] + c.side, c.loop[1] + c.side, s, p)
        d.position.set(p.x, 0.03, p.y)
        d.rotation.set(0, heading, 0)
      } else {
        const len = 2 * (BX - 0.3)
        const u = ((s % len) + len) % len
        d.position.set(-BX + 0.3 + u, 0.03, c.line + c.side * 0.4)
        scale = Math.min(u / 0.2, (len - u) / 0.2, 1)
      }
      d.position.y += Math.abs(Math.sin(t * 7 + c.phase)) * 0.006 // a little bounce in each step
      d.scale.setScalar(Math.max(scale, 0.0001))
      d.updateMatrix()
      bodies.current.setMatrixAt(i, d.matrix)
      heads.current.setMatrixAt(i, d.matrix)
    })
    bodies.current.instanceMatrix.needsUpdate = true
    heads.current.instanceMatrix.needsUpdate = true
  })
  return (
    <group>
      <instancedMesh ref={bodies} args={[personGeo, null, people.length]} castShadow frustumCulled={false}>
        <meshStandardMaterial roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={heads} args={[headGeo, null, people.length]} frustumCulled={false}>
        <meshStandardMaterial color="#c99b78" roughness={0.8} />
      </instancedMesh>
    </group>
  )
}
