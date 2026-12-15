// Getting around: an elevated train loop on pillars around the park belt,
// with a train that pulls into "Skyline Central" station, waits, and sets
// off again; and subway entrances on the corners of the money district.

import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import Many from './Many'
import { box, makePath, OUTER, OUTERZ, RAIL, roundedRect, spotsAlong, STATION_X, WALK } from './cityPlan'
import { stationSignTexture } from './textures'

const LOOP = roundedRect(RAIL.hx, RAIL.hz, RAIL.r, 8)
const PATH = makePath(LOOP, true)
const CARS = 4, GAP = 0.86
// distance along the loop where the station is (the loop's last straight runs along +x at z = +hz)
const STATION_S = PATH.length - RAIL.hx + RAIL.r + STATION_X
const TOP = RAIL.y + 0.07 // top of the track

export default function Transit({ reduce }) {
  return (
    <group>
      <Viaduct />
      <Station />
      <Train reduce={reduce} />
      <SubwayEntrances />
    </group>
  )
}

/** The track on its pillars. */
function Viaduct() {
  const parts = useMemo(() => {
    const deck = [], rails = []
    const pts = [...LOOP, LOOP[0]]
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i]
      const len = Math.hypot(bx - ax, bz - az) + 0.02, h = Math.atan2(-(bz - az), bx - ax)
      const mx = (ax + bx) / 2, mz = (az + bz) / 2
      deck.push({ p: [mx, RAIL.y, mz], r: h, s: [len, 0.07, 0.38] })
      for (const side of [-0.075, 0.075]) rails.push({ p: [mx + Math.sin(h) * side, TOP, mz + Math.cos(h) * side], r: h, s: [len, 0.014, 0.016] })
    }
    const pillars = spotsAlong(pts, 1.7, 0.4)
      .filter(([x, z]) => !(Math.abs(x - STATION_X) < 1.6 && z > 0))
      .map(([x, z]) => ({ p: [x, 0, z], s: [0.08, RAIL.y, 0.08] }))
    return { deck, rails, pillars }
  }, [])
  return (
    <group>
      <Many geometry={box} items={parts.deck} castShadow receiveShadow>
        <meshStandardMaterial color="#b9b4ab" roughness={0.85} />
      </Many>
      <Many geometry={box} items={parts.rails}>
        <meshStandardMaterial color="#9aa0a6" roughness={0.3} metalness={0.8} />
      </Many>
      <Many geometry={box} items={parts.pillars} castShadow>
        <meshStandardMaterial color="#a39d93" roughness={0.9} />
      </Many>
    </group>
  )
}

/** An elevated station: two platforms, a glass-edged canopy with the name board, and a ticket hall underneath. */
function Station() {
  const sign = useMemo(() => stationSignTexture('Skyline Central'), [])
  const z = RAIL.hz
  const roofY = TOP + 0.42
  return (
    <group position={[STATION_X, 0, z]}>
      {[-0.34, 0.34].map((dz) => (
        <mesh key={dz} geometry={box} position-z={dz} scale={[2.7, TOP, 0.28]} castShadow receiveShadow>
          <meshStandardMaterial color="#d3ccbf" roughness={0.9} />
        </mesh>
      ))}
      {[-1.15, 0, 1.15].flatMap((dx) => [-0.45, 0.45].map((dz) => (
        <mesh key={`${dx}${dz}`} geometry={box} position={[dx, TOP, dz]} scale={[0.035, 0.42, 0.035]}>
          <meshStandardMaterial color="#2e3a36" roughness={0.4} metalness={0.6} />
        </mesh>
      )))}
      <mesh geometry={box} position-y={roofY} scale={[2.9, 0.04, 1.08]} castShadow>
        <meshStandardMaterial color="#f1f2ef" roughness={0.4} metalness={0.2} />
      </mesh>
      {[1, -1].map((side) => (
        <mesh key={side} position={[0, roofY - 0.06, side * 0.545]} rotation-y={side > 0 ? 0 : Math.PI}>
          <planeGeometry args={[1.7, 0.2]} />
          <meshStandardMaterial map={sign} roughness={0.6} />
        </mesh>
      ))}
      <mesh geometry={box} scale={[1.5, RAIL.y - 0.02, 0.45]}>
        <meshStandardMaterial color="#25323a" roughness={0.1} metalness={0.5} />
      </mesh>
    </group>
  )
}

const bodyGeo = new THREE.BoxGeometry(0.8, 0.19, 0.22).translate(0, 0.095, 0)
const windowGeo = new THREE.BoxGeometry(0.7, 0.065, 0.226).translate(0, 0.12, 0)
const stripeGeo = new THREE.BoxGeometry(0.805, 0.02, 0.224).translate(0, 0.055, 0)

/** The train: four carriages that follow the curves, stopping at the station on every lap. */
function Train({ reduce }) {
  const bodies = useRef(), windows = useRef(), stripes = useRef()
  const d = useMemo(() => new THREE.Object3D(), [])
  const f = useMemo(() => ({}), []), b = useMemo(() => ({}), [])
  const stop = STATION_S + ((CARS - 1) / 2) * GAP
  const move = PATH.length / 1.9, dwell = 6
  useFrame(({ clock }) => {
    if (!bodies.current) return
    const tau = reduce ? 0 : clock.elapsedTime % (move + dwell)
    const head = tau < dwell ? stop : stop + PATH.length * glide((tau - dwell) / move)
    for (let i = 0; i < CARS; i++) {
      const s = head - i * GAP
      PATH.at(s + 0.3, f)
      PATH.at(s - 0.3, b)
      d.position.set((f.x + b.x) / 2, TOP, (f.z + b.z) / 2)
      d.rotation.set(0, Math.atan2(-(f.z - b.z), f.x - b.x), 0)
      d.updateMatrix()
      bodies.current.setMatrixAt(i, d.matrix)
      windows.current.setMatrixAt(i, d.matrix)
      stripes.current.setMatrixAt(i, d.matrix)
    }
    bodies.current.instanceMatrix.needsUpdate = windows.current.instanceMatrix.needsUpdate = stripes.current.instanceMatrix.needsUpdate = true
  })
  return (
    <group>
      <instancedMesh ref={bodies} args={[bodyGeo, null, CARS]} castShadow frustumCulled={false}>
        <meshStandardMaterial color="#e4e7ea" roughness={0.3} metalness={0.55} />
      </instancedMesh>
      <instancedMesh ref={windows} args={[windowGeo, null, CARS]} frustumCulled={false}>
        <meshStandardMaterial color="#1d2a33" roughness={0.08} metalness={0.6} />
      </instancedMesh>
      <instancedMesh ref={stripes} args={[stripeGeo, null, CARS]} frustumCulled={false}>
        <meshStandardMaterial color="#2a9d6f" roughness={0.4} />
      </instancedMesh>
    </group>
  )
}

/** Speeds up, cruises, slows down: 0 → 1. */
function glide(u) {
  const a = 0.14, v = 1 / (1 - a)
  if (u < a) return (v * u * u) / (2 * a)
  if (u < 1 - a) return v * (u - a / 2)
  return 1 - (v * (1 - u) * (1 - u)) / (2 * a)
}

const globeGeo = new THREE.SphereGeometry(0.035, 12, 8)
const poleGeo = new THREE.CylinderGeometry(0.008, 0.008, 1, 5).translate(0, 0.5, 0)

/** Subway stairs on the four corners, each with a green globe lamp. */
function SubwayEntrances() {
  const parts = useMemo(() => {
    const spots = [-1, 1].flatMap((sx) => [-1, 1].map((sz) => [sx * (OUTER + WALK / 2), sz * (OUTERZ + WALK / 2), sx, sz]))
    return {
      rails: spots.map(([x, z]) => ({ p: [x, 0.02, z], s: [0.34, 0.07, 0.17] })),
      holes: spots.map(([x, z]) => ({ p: [x, 0.09, z], s: [0.28, 0.004, 0.12] })),
      poles: spots.map(([x, z, sx]) => ({ p: [x + sx * 0.2, 0.02, z], s: [1, 0.26, 1] })),
      globes: spots.map(([x, z, sx]) => ({ p: [x + sx * 0.2, 0.29, z] })),
    }
  }, [])
  return (
    <group>
      <Many geometry={box} items={parts.rails} castShadow>
        <meshStandardMaterial color="#2c5a43" roughness={0.5} metalness={0.4} />
      </Many>
      <Many geometry={box} items={parts.holes}>
        <meshStandardMaterial color="#1b1d1f" roughness={1} />
      </Many>
      <Many geometry={poleGeo} items={parts.poles}>
        <meshStandardMaterial color="#2c5a43" roughness={0.5} metalness={0.4} />
      </Many>
      <Many geometry={globeGeo} items={parts.globes}>
        <meshStandardMaterial color="#d8ffe6" emissive="#7fe0a6" emissiveIntensity={0.7} roughness={0.3} />
      </Many>
    </group>
  )
}
