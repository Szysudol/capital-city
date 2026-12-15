// The everyday life around each district's landmarks (Landmarks.jsx draws the
// landmarks themselves): roads, car parks, lawns and trees, people walking,
// trucks making deliveries, a crowd watching the rocket, farm fields under the
// wind turbines, boats on the lake. Kept simple: everything of one kind is
// drawn in one go, and phones get fewer people.
//
// Heights, so no two flat surfaces ever sit at the same level (which flickers):
// the landmark ground pads top out at 0.013, these grounds at 0.03, and road
// and car-park markings at 0.042.

import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import Many from './Many'
import { box, makePath, ZONES } from './cityPlan'
import { seeded } from './textures'
import { Trees } from './Nature'
import { ParkedCars, Standing, Trucks, Walkers, walkersOn } from './Traffic'

export default function Grounds({ district, low, reduce }) {
  if (district === 'foundry') return <Foundry low={low} reduce={reduce} />
  if (district === 'heights') return <Heights low={low} reduce={reduce} />
  if (district === 'launch') return <Launch low={low} reduce={reduce} />
  return null
}

// ---------- shared bits ----------

const GROUND = 0.03, MARK = 0.042
const C = {
  asphalt: '#8b8c8e', concrete: '#c4beb2', lawn: '#7f9d54', gravel: '#b7a888', dirt: '#a08566',
  white: '#f4f2ec', hedge: '#5b7a3c',
}

/** A flat patch of ground: [x0, z0, x1, z1] and a colour. */
const patch = (x0, z0, x1, z1, color, top = GROUND) => ({ p: [(x0 + x1) / 2, 0, (z0 + z1) / 2], s: [x1 - x0, top, z1 - z0], color })

/** Flat patches, all drawn in one go. */
function Ground({ patches }) {
  return (
    <Many geometry={box} items={patches} receiveShadow>
      <meshStandardMaterial roughness={0.95} />
    </Many>
  )
}

/**
 * A car park: the tarmac, white bay lines and parked cars (about 3 in 4 bays
 * taken). Rows run along x when `alongX`, with the cars nose-in.
 */
function carPark([x0, z0, x1, z1], alongX, rand, rows = 2) {
  const patches = [patch(x0, z0, x1, z1, C.asphalt)]
  const lines = [], cars = []
  const len = alongX ? x1 - x0 : z1 - z0
  const depth = alongX ? z1 - z0 : x1 - x0
  const n = Math.floor((len - 0.2) / 0.34)
  for (let row = 0; row < rows; row++) {
    const across = (alongX ? z0 : x0) + (rows === 1 ? depth / 2 : row === 0 ? 0.3 : depth - 0.3)
    for (let i = 0; i <= n; i++) {
      const along = (alongX ? x0 : z0) + 0.1 + i * 0.34
      lines.push(alongX ? { p: [along, 0, across], s: [0.015, MARK, 0.34] } : { p: [across, 0, along], s: [0.34, MARK, 0.015] })
      if (i < n && rand() < 0.75) {
        const c = along + 0.17
        cars.push(alongX ? { x: c, z: across, r: Math.PI / 2 } : { x: across, z: c, r: 0 })
      }
    }
  }
  return { patches, lines, cars }
}

/** Joins several { patches, lines, cars } pieces together. */
function merge(...parts) {
  return {
    patches: parts.flatMap((p) => p.patches ?? []),
    lines: parts.flatMap((p) => p.lines ?? []),
    cars: parts.flatMap((p) => p.cars ?? []),
  }
}

function Lines({ items }) {
  return (
    <Many geometry={box} items={items}>
      <meshStandardMaterial color={C.white} roughness={0.8} />
    </Many>
  )
}

/** Trees scattered in a rectangle, kept out of the given rectangles. */
function scatter(rand, [x0, z0, x1, z1], n, avoid = [], kinds = ['broadleaf', 'broadleaf', 'conifer']) {
  const out = []
  for (let tries = 0; out.length < n && tries < n * 20; tries++) {
    const x = x0 + rand() * (x1 - x0), z = z0 + rand() * (z1 - z0)
    if (avoid.some(([a, b, c, d]) => x > a - 0.2 && x < c + 0.2 && z > b - 0.2 && z < d + 0.2)) continue
    out.push({ x, z, y: GROUND - 0.02, kind: kinds[Math.floor(rand() * kinds.length)], s: 1.1 + rand() * 0.5 })
  }
  return out
}

/** A row of trees along a line. */
const treeLine = (rand, [xa, za], [xb, zb], gap = 0.9) => {
  const n = Math.max(1, Math.floor(Math.hypot(xb - xa, zb - za) / gap))
  return Array.from({ length: n + 1 }, (_, i) => ({ x: xa + ((xb - xa) * i) / n, z: za + ((zb - za) * i) / n, y: GROUND - 0.02, kind: 'broadleaf', s: 1.05 + rand() * 0.3 }))
}

/** A straight path (or several) for walkers or trucks. */
const line = (...pts) => makePath(pts)

/** An oval loop centred on (cx, cz). */
const oval = (cx, cz, rx, rz, n = 48) => makePath(Array.from({ length: n }, (_, i) => [cx + Math.cos((i / n) * Math.PI * 2) * rx, cz + Math.sin((i / n) * Math.PI * 2) * rz]), true)

const TRUCK_CABS = ['#c8372d', '#2f6db5', '#f2c230', '#2a9d6f', '#e9e6df']
const trucksOn = (rand, paths, n, speed = 0.55) => Array.from({ length: n }, (_, i) => {
  const path = paths[i % paths.length]
  return { path, s0: rand() * path.length, speed: speed * (0.85 + rand() * 0.3), rev: rand() < 0.5, color: TRUCK_CABS[Math.floor(rand() * TRUCK_CABS.length)] }
})

// ---------- Foundry Row: around the chip factories and the port ----------

function Foundry({ low }) {
  const parts = useMemo(() => {
    const rand = seeded(201)
    const [x0, z0, x1, z1] = ZONES.fabs
    const site = merge(
      { patches: [
        patch(x0 + 0.2, 7.3, 88.6, 7.85, C.asphalt),       // the service road along the front
        patch(x0 + 0.2, 7.85, 79.6, 8.35, C.lawn),         // a strip of lawn with trees
        patch(85.2, 7.85, 88.1, 15.9, C.lawn),             // the green between the factory and the cooling towers
        patch(78.15, 7.85, 79.75, 15.9, C.concrete),       // the yard between the halls
        patch(x0 + 0.2, 9.55, 78.1, 9.78, C.concrete),     // the footpath to the doors
      ] },
      carPark([x0 + 0.3, 8.4, 71.6, 9.5], true, rand),
      carPark([72.2, 8.4, 77.9, 9.5], true, rand),
    )
    site.lines.push(...Array.from({ length: 22 }, (_, i) => ({ p: [x0 + 0.6 + i * 1.12, 0, 7.575], s: [0.5, MARK, 0.025] }))) // centre line
    const trees = [
      ...treeLine(rand, [x0 + 0.6, 8.1], [79.3, 8.1], 1.1),
      ...scatter(rand, [85.4, 8.1, 87.9, 15.6], 14),
      ...treeLine(rand, [x0 + 0.6, 16.15], [77.2, 16.15], 1.3),
    ]
    const walkers = walkersOn([
      { paths: [line([x0 + 0.4, 9.66], [78, 9.66]), line([78.9, 8.2], [78.9, 15.6])], y: GROUND, n: low ? 5 : 12 },
      { paths: [oval(86.6, 11.8, 1.1, 3.2)], y: GROUND, n: low ? 2 : 5 },
    ], rand)
    const trucks = [
      ...trucksOn(rand, [line([x0 + 0.3, 7.47], [88.5, 7.47]), line([88.5, 7.68], [x0 + 0.3, 7.68])], low ? 2 : 4),
      ...trucksOn(rand, [line([x0 + 0.3, -9.75], [92.3, -9.75])], low ? 2 : 4, 0.7), // along the quay, between the container stacks
    ]
    return { site, trees, walkers, trucks }
  }, [low])
  return <Life {...parts} />
}

// ---------- Cloud Heights: around the data centres and the lake ----------

function Heights({ low, reduce }) {
  const parts = useMemo(() => {
    const rand = seeded(301)
    const [x0, z0, x1, z1] = ZONES.datacenters
    const site = merge(
      { patches: [
        patch(x0 + 0.2, z0 + 0.2, x1 - 0.2, 72.6, C.lawn),     // lawn along the front
        patch(-3, 72.6, 3, 74.5, C.lawn),                       // the entrance garden
        patch(-0.35, 71.6, 0.35, 74.5, C.concrete),             // the entrance path
        patch(x0 + 0.2, 79.75, x1 - 0.2, 80.4, C.asphalt),      // the service road behind
        patch(x0 + 0.2, 77.6, x1 - 0.2, 79.6, C.concrete),      // the yard for generators and cooling
        patch(-4.15, 72.6, -3.25, 79.6, C.concrete), patch(3.25, 72.6, 4.15, 79.6, C.concrete), // paths between the halls
      ] },
      carPark([x0 + 0.9, 72.75, -4.4, 74.4], true, rand),
      carPark([4.4, 72.75, x1 - 0.9, 74.4], true, rand),
    )
    // backup generators (with exhaust stacks) and big cooling units in the back yard
    const kit = []
    for (let x = x0 + 0.8; x < x1 - 0.6; x += 0.75) {
      if (Math.abs(Math.abs(x) - 3.7) < 0.7) continue
      const gen = Math.round((x - x0) / 0.75) % 3 !== 0
      kit.push(gen
        ? { p: [x, GROUND, 78.25], s: [0.5, 0.26, 0.34], color: '#4c5a52' }
        : { p: [x, GROUND, 78.3], s: [0.6, 0.34, 0.6], color: '#b9bec4' })
      if (gen) kit.push({ p: [x + 0.15, GROUND, 78.25], s: [0.05, 0.42, 0.05], color: '#55595e' })
    }
    kit.push({ p: [-1.6, GROUND, 72.0], s: [0.5, 0.32, 0.4], color: '#e9e6df' }) // the gatehouse
    const trees = [
      ...treeLine(rand, [x0 + 0.5, 72.05], [-3.4, 72.05], 0.95),
      ...treeLine(rand, [3.4, 72.05], [x1 - 0.5, 72.05], 0.95),
      ...scatter(rand, [-2.8, 72.8, 2.8, 74.3], 5, [[-0.5, 72.6, 0.5, 74.5]]),
    ]
    const [lx, lz] = [(ZONES.lake[0] + ZONES.lake[2]) / 2, (ZONES.lake[1] + ZONES.lake[3]) / 2]
    const walkers = walkersOn([
      { paths: [line([0, 71.6], [0, 74.4]), line([x0 + 0.4, 72.68], [x1 - 0.4, 72.68]), line([-3.7, 72.7], [-3.7, 79.5]), line([3.7, 72.7], [3.7, 79.5])], y: GROUND, n: low ? 5 : 12 },
      { paths: [oval(lx, lz, 5.72, 8.72, 64)], y: 0.04, n: low ? 5 : 12 }, // round the lake shore
    ], rand)
    const trucks = trucksOn(rand, [line([x0 + 0.3, 79.95], [x1 - 0.3, 79.95]), line([x1 - 0.3, 80.2], [x0 + 0.3, 80.2])], low ? 1 : 3)
    return { site, kit, trees, walkers, trucks, lake: [lx, lz] }
  }, [low])
  return (
    <group>
      <Life {...parts} />
      <Boats center={parts.lake} reduce={reduce} />
    </group>
  )
}

/** A couple of small sailing boats and a rowing boat at the jetty, rocking gently on the lake. */
function Boats({ center: [cx, cz], reduce }) {
  const boats = [
    { x: cx - 1.6, z: cz - 4.2, r: 0.6, sail: '#f4f2ec' },
    { x: cx + 2.4, z: cz - 0.8, r: 2.2, sail: '#e2533f' },
    { x: cx - 2.4, z: cz + 3.6, r: -0.4, sail: '#f4f2ec' },
  ]
  const refs = useRef([])
  useFrame(({ clock }) => {
    if (reduce) return
    refs.current.forEach((g, i) => {
      if (!g) return
      const t = clock.elapsedTime + i * 2
      g.rotation.z = Math.sin(t * 1.3) * 0.05
      g.position.x = boats[i].x + Math.sin(t * 0.12 + i) * 0.5 // drifting slowly
    })
  })
  return (
    <group>
      {boats.map((b, i) => (
        <group key={i} ref={(el) => (refs.current[i] = el)} position={[b.x, 0.04, b.z]} rotation-y={b.r}>
          <mesh geometry={box} scale={[0.5, 0.06, 0.16]} castShadow>
            <meshStandardMaterial color="#f4f2ec" roughness={0.5} />
          </mesh>
          <mesh position={[0.02, 0.3, 0]} castShadow>
            <coneGeometry args={[0.14, 0.48, 3]} />
            <meshStandardMaterial color={b.sail} roughness={0.7} side={THREE.DoubleSide} />
          </mesh>
        </group>
      ))}
      <mesh geometry={box} position={[cx - 3.6, 0.04, cz - 3.25]} scale={[0.34, 0.05, 0.13]}>
        <meshStandardMaterial color="#8a5a3c" roughness={0.8} />
      </mesh>
    </group>
  )
}

// ---------- Launch Point: around the rocket, the stadium, the turbines and the solar farm ----------

function Launch({ low, reduce }) {
  const parts = useMemo(() => {
    const rand = seeded(401)
    // the launch site (see LaunchPad in Landmarks.jsx for where things stand)
    const site = merge(
      { patches: [
        patch(66.3, 55.95, 90.1, 56.65, C.asphalt),     // the access road
        patch(69.4, 51.75, 74, 53.5, C.concrete),       // the hangar's apron
        patch(71.1, 53.5, 72.3, 55.95, C.asphalt),      // the hangar's drive
        patch(85.2, 54.75, 86.1, 55.95, C.asphalt),     // the control building's drive
        patch(69.2, 53.75, 74.8, 55.7, C.lawn),         // the viewing lawn
      ] },
      carPark([86.9, 47.0, 89.9, 53.4], false, rand),
    )
    site.lines.push(...Array.from({ length: 22 }, (_, i) => ({ p: [66.7 + i * 1.08, 0, 56.3], s: [0.5, MARK, 0.025] })))
    // a white fence in front of the viewing lawn, and the crowd behind it, all facing the rocket
    site.lines.push({ p: [72, 0, 53.72], s: [5.4, 0.1, 0.02] })
    const crowd = []
    for (let i = 0; i < (low ? 26 : 60); i++) {
      const x = 69.5 + rand() * 5, z = 53.85 + rand() * rand() * 1.7
      crowd.push({ x, z, y: GROUND, r: Math.atan2(78.2 - x, 51.7 - z) - Math.PI / 2 })
    }

    // the stadium: a paved ring round it, a car park and trees in the corners
    const [s0, t0, s1, t1] = ZONES.stadium
    const sc = [58.8, (t0 + t1) / 2]
    const stadium = merge({ patches: [patch(64.55, t0 + 0.4, 64.85, t1 - 0.4, C.concrete)] }, carPark([64.95, t0 + 0.5, s1 - 0.25, t1 - 0.5], false, rand, 2))
    const corner = [[s0 + 0.3, t0 + 0.3, s0 + 2.2, t0 + 2], [s0 + 0.3, t1 - 2, s0 + 2.2, t1 - 0.3]]

    // farm fields under the wind turbines, with a farm track and a farmyard
    const [f0, g0, f1, g1] = ZONES.turbines
    const fields = []
    const CROPS = ['#c9b15e', '#6f9a45', '#8f7152', '#a9bf63', '#7da84c', '#d2bd6e']
    let k = 0
    for (let z = g0 + 0.3; z < g1 - 0.5; z += 4) {
      const z2 = Math.min(z + 3.8, g1 - 0.3)
      fields.push(patch(f0 + 0.3, z, 98.05, z2, CROPS[k++ % CROPS.length]))
      fields.push(patch(98.55, z, f1 - 0.3, z2, CROPS[(k + 2) % CROPS.length]))
    }
    const farm = { patches: [patch(98.05, g0 + 0.3, 98.55, g1 - 0.3, C.dirt, MARK), patch(100.6, 62.6, 103.4, 65.6, C.gravel, MARK)] }
    const barns = [
      { p: [101.2, GROUND, 63.4], s: [1.1, 0.5, 0.7], color: '#9e3b2e' },
      { p: [102.6, GROUND, 64.8], s: [0.8, 0.4, 0.6], color: '#f1ede3' },
      { p: [102.9, GROUND, 63.2], s: [0.32, 0.95, 0.32], color: '#c9ced4', round: true },
    ]
    const tracks = [line([98.3, g0 + 0.5], [98.3, g1 - 0.5])]

    const trees = [
      ...scatter(rand, [66.4, 46.3, 86.4, 47.8], low ? 14 : 24, [[82, 48.8, 84.6, 50.2]]),
      ...scatter(rand, [66.3, 47.8, 69.2, 51.5], 6),
      ...scatter(rand, [74.9, 53.8, 84.8, 55.7], 5, [[75.4, 48.9, 81, 54.6]]),
      ...corner.flatMap((r) => scatter(rand, r, 4)),
      ...scatter(rand, [100.3, 61.6, 103.7, 66.6], 6, [[100.6, 62.6, 103.4, 65.6]]),
      ...treeLine(rand, [f0 + 0.4, g0 + 0.15], [f1 - 0.4, g0 + 0.15], 1.4),
      ...treeLine(rand, [ZONES.solar[0] + 0.4, ZONES.solar[3] - 0.25], [ZONES.solar[2] - 0.4, ZONES.solar[3] - 0.25], 1.3), // along the solar farm's far edge
    ]
    const walkers = walkersOn([
      { paths: [line([66.5, 55.85], [90, 55.85]), line([86.6, 47.2], [86.6, 55.8])], y: GROUND, n: low ? 4 : 10 },
      { paths: [oval(sc[0], sc[1], 5.25, 6.0)], y: 0.032, n: low ? 8 : 20 },
    ], rand)
    const trucks = [
      ...trucksOn(rand, [line([66.4, 56.12], [90, 56.12]), line([90, 56.48], [66.4, 56.48])], low ? 1 : 3),
      ...trucksOn(rand, tracks, 1, 0.25).map((t) => ({ ...t, color: '#3f7d3a' })), // a tractor on the farm track
    ]
    return { site: merge(site, stadium, { patches: [...fields] }, farm), crowd, barns, trees, walkers, trucks, stadium: sc }
  }, [low])
  return (
    <group>
      <Life {...parts} />
      <Standing spots={parts.crowd} seed={9} />
      <StadiumPlaza center={parts.stadium} />
      <Farm barns={parts.barns} />
      <RocketSteam reduce={reduce} />
    </group>
  )
}

/** The paved ring round the stadium, where the fans walk. */
function StadiumPlaza({ center: [cx, cz] }) {
  return (
    <mesh rotation-x={-Math.PI / 2} position={[cx, 0.032, cz]} scale={[6.0, 6.85, 1]} receiveShadow>
      <ringGeometry args={[0.75, 0.95, 64]} />
      <meshStandardMaterial color={C.concrete} roughness={0.95} />
    </mesh>
  )
}

/** A red barn with a dark roof, a farmhouse and a silo. */
function Farm({ barns }) {
  return barns.map((b, i) => (
    <group key={i} position={b.p}>
      {b.round ? (
        <mesh position-y={b.s[1] / 2} castShadow>
          <cylinderGeometry args={[b.s[0] / 2, b.s[0] / 2, b.s[1], 14]} />
          <meshStandardMaterial color={b.color} roughness={0.5} metalness={0.3} />
        </mesh>
      ) : (
        <>
          <mesh geometry={box} scale={b.s} castShadow receiveShadow>
            <meshStandardMaterial color={b.color} roughness={0.8} />
          </mesh>
          <mesh position-y={b.s[1] + 0.12} rotation-z={Math.PI / 4} scale={[b.s[1] * 0.42, b.s[1] * 0.42, b.s[2] + 0.04]} castShadow>
            <boxGeometry />
            <meshStandardMaterial color="#4a4542" roughness={0.8} />
          </mesh>
        </>
      )}
    </group>
  ))
}

/** Wisps of vapour drifting off the rocket as it is fuelled. */
const puffGeo = new THREE.IcosahedronGeometry(1, 2)
function RocketSteam({ reduce }) {
  const group = useRef()
  const puffs = useMemo(() => Array.from({ length: 7 }, (_, i) => ({ k: i / 7, side: i % 2 ? 1 : -1 })), [])
  useFrame(({ clock }) => {
    group.current?.children.forEach((m, i) => {
      const { k, side } = puffs[i]
      const u = reduce ? k : (clock.elapsedTime * 0.12 + k) % 1
      m.position.set(78.2 + side * (0.3 + u * 1.4), 0.25 + u * 0.5 + (i % 3) * 0.9, 51.7 + u * 0.6)
      m.scale.setScalar(0.12 + u * 0.4)
      m.material.opacity = 0.55 * (1 - u) * Math.min(u * 5, 1)
    })
  })
  return (
    <group ref={group}>
      {puffs.map((_, i) => (
        <mesh key={i} geometry={puffGeo}>
          <meshStandardMaterial color="#ffffff" transparent opacity={0.4} roughness={1} depthWrite={false} />
        </mesh>
      ))}
    </group>
  )
}

// ---------- drawing a district's grounds ----------

function Life({ site, kit = [], trees, walkers, trucks }) {
  return (
    <group>
      <Ground patches={site.patches} />
      <Lines items={site.lines} />
      <ParkedCars spots={site.cars} />
      {kit.length > 0 && (
        <Many geometry={box} items={kit} castShadow receiveShadow>
          <meshStandardMaterial roughness={0.6} metalness={0.25} />
        </Many>
      )}
      <Trees spots={trees} seed={17} />
      <Walkers people={walkers} />
      <Trucks trucks={trucks} y={GROUND} />
    </group>
  )
}
