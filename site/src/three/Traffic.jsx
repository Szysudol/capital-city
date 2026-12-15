// Everything that moves on the ground: cars, taxis and buses on the ring road,
// the avenue and the grid of streets; people strolling the sidewalks, the
// park path, the boardwalk and the pier. Walkers, Standing, ParkedCars and
// Trucks are also used around the landmarks (see Grounds.jsx).

import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import {
  AVE, BOARDWALK, BX, BZ, coastLine, COAST_Z, makePath, OUTER, OUTERZ, PIER_X, roundedRect, RW, SAND, streetSegments,
} from './cityPlan'
import { HILL_TOP } from './hill'
import { HILL } from './layout'
import { seeded } from './textures'
import Many from './Many'

const CAR_COLORS = ['#f2f2f0', '#1d1e20', '#9fa4a8', '#5d6266', '#22324a', '#8c1c1c', '#e8e4da', '#3b4a3a', '#2a2a2c', '#b8bcc0', '#2f5f8a', '#c9c3b5']
const TAXI = '#f2c230'
const BUS_COLORS = ['#c8372d', '#2f6db5', '#2a9d6f']

const geo = {
  chassis: new THREE.BoxGeometry(0.27, 0.035, 0.125).translate(0, 0.022, 0),
  body: new THREE.BoxGeometry(0.26, 0.045, 0.12).translate(0, 0.055, 0),
  cabin: new THREE.BoxGeometry(0.14, 0.045, 0.104).translate(-0.01, 0.098, 0),
  bus: new THREE.BoxGeometry(0.56, 0.13, 0.14).translate(0, 0.08, 0),
  busWindows: new THREE.BoxGeometry(0.5, 0.045, 0.144).translate(0, 0.115, 0),
  person: new THREE.CapsuleGeometry(0.016, 0.045, 3, 6).translate(0, 0.04, 0),
  head: new THREE.SphereGeometry(0.014, 8, 6).translate(0, 0.088, 0),
  truckBase: new THREE.BoxGeometry(0.5, 0.04, 0.14).translate(0, 0.024, 0),
  truckCab: new THREE.BoxGeometry(0.12, 0.1, 0.14).translate(0.18, 0.09, 0),
  truckBox: new THREE.BoxGeometry(0.34, 0.15, 0.15).translate(-0.06, 0.115, 0),
}

/** Moves every vehicle or walker along its path. Returns the position/heading, and a 0-1 size for pulling in and out at the ends of open streets. */
function place(it, t, out) {
  const u = it.s0 + t * it.speed
  const L = it.path.length
  if (it.path.closed) {
    it.path.at(it.rev ? -u : u, out)
    out.fade = 1
  } else {
    const s = ((u % L) + L) % L
    it.path.at(it.rev ? L - s : s, out)
    out.fade = Math.min(s / 0.5, (L - s) / 0.5, 1)
  }
  if (it.rev) out.h += Math.PI
  return out
}

function useColors(ref, list) {
  useLayoutEffect(() => {
    const c = new THREE.Color()
    list.forEach((it, i) => ref.current?.setColorAt(i, c.set(it.color)))
    if (ref.current?.instanceColor) ref.current.instanceColor.needsUpdate = true
  }, [ref, list])
}

export function Vehicles({ low, center }) {
  const { cars, buses } = useMemo(() => {
    const rand = seeded(44)
    const [cx, cz] = center
    const at = (pts) => pts.map(([x, z]) => [x + cx, z + cz])
    const lanes = [
      { path: makePath(at(roundedRect(BX + 0.36, BZ + 0.36, 0.45)), true), rev: false, n: low ? 6 : 11, speed: 0.75 },
      { path: makePath(at(roundedRect(OUTER - 0.36, OUTERZ - 0.36, 0.6)), true), rev: true, n: low ? 6 : 12, speed: 0.85, buses: true },
    ]
    // the streets around this district (each cut to a window round it)
    const HX = 40, HZ = 34
    for (const r of streetSegments()) {
      let a = r.alongX ? r.x - r.len / 2 : r.z - r.len / 2, b = r.alongX ? r.x + r.len / 2 : r.z + r.len / 2
      const across = r.alongX ? r.z - cz : r.x - cx
      if (Math.abs(across) > (r.alongX ? HZ : HX)) continue
      const mid = r.alongX ? cx : cz, half = r.alongX ? HX : HZ
      a = Math.max(a, mid - half); b = Math.min(b, mid + half)
      if (b - a < 2) continue
      for (const side of [-1, 1]) {
        const off = side * 0.22
        const pts = r.alongX ? [[a, r.z + off], [b, r.z + off]] : [[r.x + off, a], [r.x + off, b]]
        lanes.push({ path: makePath(pts), rev: side < 0, n: Math.max(1, Math.round((b - a) / (low ? 11 : 5.5))), speed: 0.7 + rand() * 0.35, buses: true })
      }
    }
    const cars = [], buses = []
    for (const lane of lanes) {
      for (let i = 0; i < lane.n; i++) {
        const it = { ...lane, s0: (i / lane.n) * lane.path.length + rand() * 0.8 }
        if (lane.buses && rand() < 0.1) buses.push({ ...it, speed: it.speed * 0.8, color: BUS_COLORS[Math.floor(rand() * BUS_COLORS.length)] })
        else cars.push({ ...it, color: rand() < 0.12 ? TAXI : CAR_COLORS[Math.floor(rand() * CAR_COLORS.length)] })
      }
    }
    return { cars, buses }
  }, [low, center])

  const chassis = useRef(), bodies = useRef(), cabins = useRef(), busBodies = useRef(), busWindows = useRef()
  useColors(bodies, cars)
  useColors(busBodies, buses)
  const d = useMemo(() => new THREE.Object3D(), [])
  const p = useMemo(() => ({}), [])
  useFrame(({ clock }) => {
    if (!bodies.current) return
    const t = clock.elapsedTime
    const put = (list, meshes) => {
      list.forEach((it, i) => {
        place(it, t, p)
        d.position.set(p.x, 0.005, p.z)
        d.rotation.set(0, p.h, 0)
        d.scale.setScalar(Math.max(p.fade, 0.0001))
        d.updateMatrix()
        for (const m of meshes) m.current.setMatrixAt(i, d.matrix)
      })
      for (const m of meshes) m.current.instanceMatrix.needsUpdate = true
    }
    put(cars, [chassis, bodies, cabins])
    if (buses.length) put(buses, [busBodies, busWindows])
  })
  return (
    <group>
      <instancedMesh ref={chassis} args={[geo.chassis, null, cars.length]} frustumCulled={false}>
        <meshStandardMaterial color="#202224" roughness={0.8} />
      </instancedMesh>
      <instancedMesh ref={bodies} args={[geo.body, null, cars.length]} castShadow frustumCulled={false}>
        <meshStandardMaterial roughness={0.25} metalness={0.45} />
      </instancedMesh>
      <instancedMesh ref={cabins} args={[geo.cabin, null, cars.length]} frustumCulled={false}>
        <meshStandardMaterial color="#1c232b" roughness={0.08} metalness={0.7} />
      </instancedMesh>
      {buses.length > 0 && (
        <>
          <instancedMesh ref={busBodies} args={[geo.bus, null, buses.length]} castShadow frustumCulled={false}>
            <meshStandardMaterial roughness={0.4} metalness={0.2} />
          </instancedMesh>
          <instancedMesh ref={busWindows} args={[geo.busWindows, null, buses.length]} frustumCulled={false}>
            <meshStandardMaterial color="#1c232b" roughness={0.08} metalness={0.6} />
          </instancedMesh>
        </>
      )}
    </group>
  )
}

const CLOTHES = ['#2f3e5a', '#8b3a3a', '#d9cfba', '#3e5c46', '#222222', '#c88a3a', '#6b6f78', '#f0ede6', '#4a3a5e', '#e2533f', '#2a9d8f']
const SKIN = ['#c99b78', '#8d5e3c', '#e2b896', '#a8754f', '#5e3e2a', '#d8a882']

export function People({ low, center }) {
  const people = useMemo(() => {
    const rand = seeded(55)
    const [cx, cz] = center
    const at = (pts) => pts.map(([x, z]) => [x + cx, z + cz])
    const nearHere = (pts) => pts.filter(([x, z]) => Math.abs(x - cx) < 44 && Math.abs(z - cz) < 38)
    const loops = (hx, hz, r) => [-0.07, 0, 0.07].map((o) => makePath(at(roundedRect(hx + o, hz + o, r + o)), true))
    const routes = [
      { paths: loops(BX - 0.12, BZ - 0.12, 0.2), y: 0.03, n: low ? 8 : 16 },
      { paths: loops(OUTER + 0.3, OUTERZ + 0.3, 0.3), y: 0.03, n: low ? 8 : 16 },
      { paths: loops(9.6, 5.75, 0.9), y: 0.012, n: low ? 8 : 18 },
      // strolling along the promenade on top of the hill
      { paths: [-0.32, -0.12, 0.12, 0.32].map((z) => makePath(at([[-HILL_TOP[0] + 0.2, z], [HILL_TOP[0] - 0.2, z]]))), y: HILL + 0.012, n: low ? 6 : 12 },
    ]
    const walk = [0.25, 0.4, 0.55].map((dd) => nearHere(coastLine(SAND + BOARDWALK * dd, 110, 24)))
    if (walk[0].length > 1) routes.push({ paths: walk.map((pts) => makePath(pts)), y: -0.02, n: low ? 16 : 40 })
    if (Math.hypot(PIER_X - cx, COAST_Z - cz) < 30) {
      routes.push({ paths: [-0.2, 0.2].map((dx) => makePath([[PIER_X + dx, COAST_Z + SAND - 0.3], [PIER_X + dx, COAST_Z - 5.6]])), y: 0.135, n: low ? 3 : 8 })
    }
    return walkersOn(routes, rand)
  }, [low, center])
  return <Walkers people={people} />
}

/** Walkers spread along routes: [{ paths, y, n }], each walker on one of its route's paths. */
export function walkersOn(routes, rand) {
  const list = []
  for (const r of routes) for (let i = 0; i < r.n; i++) {
    const path = r.paths[Math.floor(rand() * r.paths.length)]
    list.push({
      path, y: r.y, s0: rand() * path.length, rev: rand() < 0.5, speed: 0.1 + rand() * 0.08, phase: rand() * 6,
      color: CLOTHES[Math.floor(rand() * CLOTHES.length)], skin: SKIN[Math.floor(rand() * SKIN.length)],
    })
  }
  return list
}

/** People walking along their paths (from walkersOn). */
export function Walkers({ people }) {
  const bodies = useRef(), heads = useRef()
  useColors(bodies, people)
  const skins = useMemo(() => people.map((x) => ({ color: x.skin })), [people])
  useColors(heads, skins)
  const d = useMemo(() => new THREE.Object3D(), [])
  const p = useMemo(() => ({}), [])
  useFrame(({ clock }) => {
    if (!bodies.current) return
    const t = clock.elapsedTime
    people.forEach((it, i) => {
      place(it, t, p)
      d.position.set(p.x, it.y + Math.abs(Math.sin(t * 7 + it.phase)) * 0.006, p.z) // a little bounce in each step
      d.rotation.set(0, p.h, 0)
      d.scale.setScalar(Math.max(p.fade, 0.0001))
      d.updateMatrix()
      bodies.current.setMatrixAt(i, d.matrix)
      heads.current.setMatrixAt(i, d.matrix)
    })
    bodies.current.instanceMatrix.needsUpdate = heads.current.instanceMatrix.needsUpdate = true
  })
  return (
    <group>
      <instancedMesh ref={bodies} args={[geo.person, null, people.length]} castShadow frustumCulled={false}>
        <meshStandardMaterial roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={heads} args={[geo.head, null, people.length]} frustumCulled={false}>
        <meshStandardMaterial roughness={0.8} />
      </instancedMesh>
    </group>
  )
}

/** People standing still (a crowd watching, a queue): spots [{ x, z, y?, r? }]. */
export function Standing({ spots, seed = 3 }) {
  const items = useMemo(() => {
    const rand = seeded(seed)
    return spots.map((t) => ({ p: [t.x, t.y ?? 0, t.z], r: t.r ?? rand() * 6.28, color: CLOTHES[Math.floor(rand() * CLOTHES.length)], skin: SKIN[Math.floor(rand() * SKIN.length)] }))
  }, [spots, seed])
  const heads = useMemo(() => items.map((it) => ({ ...it, color: it.skin })), [items])
  return (
    <group>
      <Many geometry={geo.person} items={items} castShadow><meshStandardMaterial roughness={0.9} /></Many>
      <Many geometry={geo.head} items={heads}><meshStandardMaterial roughness={0.8} /></Many>
    </group>
  )
}

/** Parked cars: spots [{ x, z, r }] (r = which way it points). */
export function ParkedCars({ spots, seed = 5 }) {
  const items = useMemo(() => {
    const rand = seeded(seed)
    return spots.map((t) => ({ p: [t.x, t.y ?? 0.03, t.z], r: t.r ?? 0, color: CAR_COLORS[Math.floor(rand() * CAR_COLORS.length)] }))
  }, [spots, seed])
  return (
    <group>
      <Many geometry={geo.chassis} items={items}><meshStandardMaterial color="#202224" roughness={0.8} /></Many>
      <Many geometry={geo.body} items={items} castShadow><meshStandardMaterial roughness={0.25} metalness={0.45} /></Many>
      <Many geometry={geo.cabin} items={items}><meshStandardMaterial color="#1c232b" roughness={0.08} metalness={0.7} /></Many>
    </group>
  )
}

/** Trucks (a white box behind a coloured cab) driving round paths: [{ path, s0, speed, rev, color }]. */
export function Trucks({ trucks, y = 0.03 }) {
  const cabs = useRef(), boxes = useRef(), wheels = useRef()
  useColors(cabs, trucks)
  const d = useMemo(() => new THREE.Object3D(), [])
  const p = useMemo(() => ({}), [])
  useFrame(({ clock }) => {
    if (!cabs.current) return
    trucks.forEach((it, i) => {
      place(it, clock.elapsedTime, p)
      d.position.set(p.x, y, p.z)
      d.rotation.set(0, p.h, 0)
      d.scale.setScalar(Math.max(p.fade, 0.0001))
      d.updateMatrix()
      for (const m of [cabs, boxes, wheels]) m.current.setMatrixAt(i, d.matrix)
    })
    for (const m of [cabs, boxes, wheels]) m.current.instanceMatrix.needsUpdate = true
  })
  return (
    <group>
      <instancedMesh ref={wheels} args={[geo.truckBase, null, trucks.length]} frustumCulled={false}>
        <meshStandardMaterial color="#202224" roughness={0.8} />
      </instancedMesh>
      <instancedMesh ref={cabs} args={[geo.truckCab, null, trucks.length]} castShadow frustumCulled={false}>
        <meshStandardMaterial roughness={0.35} metalness={0.3} />
      </instancedMesh>
      <instancedMesh ref={boxes} args={[geo.truckBox, null, trucks.length]} castShadow frustumCulled={false}>
        <meshStandardMaterial color="#f1efe9" roughness={0.6} />
      </instancedMesh>
    </group>
  )
}
