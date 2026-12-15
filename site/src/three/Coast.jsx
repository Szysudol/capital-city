// The waterfront: the land itself, a sandy beach with umbrellas, a wooden
// boardwalk with a railing, the sea (rippling, with shallows and a line of
// surf), a pier with a big wheel turning slowly at its end, a lighthouse on
// the breakwater, and boats sailing about.

import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import Many from './Many'
import {
  BOARDWALK, box, COAST_R, COAST_X, COAST_Z, coastLine, landGeometry, makePath, PIER_X, ribbonGeometry, SAND, spotsAlong,
} from './cityPlan'
import { fadeTexture, planksTexture, sandTexture, seeded, waterNormals } from './textures'
import { SCENE } from '../theme'

const PIER_START = COAST_Z + SAND - 0.1, PIER_END = COAST_Z - 7.2, DECK = 0.16
const WHEEL = { z: PIER_END + 1.3, y: 1.3, r: 1.05, cars: 14 }

export default function Coast({ low, reduce }) {
  return (
    <group>
      <Land />
      <Sea reduce={reduce} />
      <Beach low={low} />
      <Pier />
      <BigWheel reduce={reduce} />
      <Lighthouse reduce={reduce} />
      <Boats low={low} reduce={reduce} />
    </group>
  )
}

/** Sand, then the boardwalk, then the city's streets, each a step further inland. */
function Land() {
  const mats = useMemo(() => {
    const sand = sandTexture(); sand.repeat.set(0.5, 0.5)
    const planks = planksTexture(); planks.repeat.set(1.2, 1.2)
    return { sand, planks }
  }, [])
  return (
    <group rotation-x={-Math.PI / 2}>
      <mesh geometry={useMemo(() => landGeometry(0), [])} position-z={-0.03} receiveShadow>
        <meshStandardMaterial map={mats.sand} roughness={1} />
      </mesh>
      <mesh geometry={useMemo(() => landGeometry(SAND), [])} position-z={-0.02} receiveShadow>
        <meshStandardMaterial map={mats.planks} roughness={0.9} />
      </mesh>
      <mesh geometry={useMemo(() => landGeometry(SAND + BOARDWALK), [])} position-z={-0.01} receiveShadow>
        <meshStandardMaterial color={SCENE.ground} roughness={0.95} />
      </mesh>
    </group>
  )
}

/** The sea: a rippled, glossy surface that reflects the sky, with lighter shallows and surf at the shore. */
function Sea({ reduce }) {
  const water = useMemo(() => {
    // A calm, plain blue: only a very faint, slow swell catches the light.
    const normalMap = waterNormals()
    normalMap.repeat.set(9, 9)
    return new THREE.MeshStandardMaterial({
      color: SCENE.water, roughness: 0.32, metalness: 0, normalMap, normalScale: new THREE.Vector2(0.06, 0.06), envMapIntensity: 0.7,
    })
  }, [])
  const surf = useRef()
  const shore = useMemo(() => coastLine(0, 120, 24), [])
  const shallowGeo = useMemo(() => ribbonGeometry(shore, 0, 2.6, -0.04), [shore])
  const surfGeo = useMemo(() => ribbonGeometry(shore, -0.05, 0.28, -0.035), [shore])
  const fade = useMemo(() => fadeTexture(1.4), [])
  const surfFade = useMemo(() => fadeTexture(0.8), [])
  useFrame(({ clock }, dt) => {
    if (reduce) return
    water.normalMap.offset.x += dt * 0.0016
    water.normalMap.offset.y += dt * 0.001
    if (surf.current) surf.current.material.opacity = 0.55 + Math.sin(clock.elapsedTime * 1.4) * 0.25
  })
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position-y={-0.05} material={water}>
        <planeGeometry args={[1600, 1600]} />
      </mesh>
      <mesh geometry={shallowGeo}>
        <meshStandardMaterial color="#6cc3c0" alphaMap={fade} transparent opacity={0.6} roughness={0.1} depthWrite={false} />
      </mesh>
      <mesh ref={surf} geometry={surfGeo}>
        <meshStandardMaterial color="#ffffff" alphaMap={surfFade} transparent opacity={0.6} roughness={0.5} depthWrite={false} />
      </mesh>
    </group>
  )
}

const UMBRELLAS = ['#e2533f', '#f2c14e', '#2a9d8f', '#f7f3ea', '#3d6bd8', '#ef8a3c']
const umbrellaTop = new THREE.ConeGeometry(0.15, 0.06, 10).translate(0, 0.03, 0)
const thinPole = new THREE.CylinderGeometry(0.006, 0.006, 1, 4).translate(0, 0.5, 0)
const towelGeo = new THREE.BoxGeometry(0.08, 0.004, 0.16)

/** Umbrellas and towels on the sand, and the boardwalk's railing and lamps. */
function Beach({ low }) {
  const parts = useMemo(() => {
    const rand = seeded(61)
    const umbrellas = [], poles = [], towels = []
    for (const [x, z, h] of spotsAlong(coastLine(SAND * 0.5, low ? 24 : 32), low ? 1.6 : 0.85, 1.2)) {
      if (Math.abs(x - PIER_X) < 0.9 && z < COAST_Z + SAND + 0.2) continue
      if (rand() < 0.25) continue
      const jx = (rand() - 0.5) * 0.4, jz = (rand() - 0.5) * 0.4
      const px = x + Math.sin(h) * jx, pz = z + Math.cos(h) * jx + jz * 0.2
      umbrellas.push({ p: [px, 0.2, pz], r: [0, 0, (rand() - 0.5) * 0.25], color: UMBRELLAS[Math.floor(rand() * UMBRELLAS.length)] })
      poles.push({ p: [px, -0.03, pz], s: [1, 0.23, 1] })
      towels.push({ p: [px + 0.1, -0.026, pz + 0.06], r: h + rand(), color: UMBRELLAS[Math.floor(rand() * UMBRELLAS.length)] })
    }
    // railing on the sea side of the boardwalk: posts and a top rail
    const line = coastLine(SAND + 0.05, 110, 16)
    const posts = spotsAlong(line, 0.32).map(([x, z]) => ({ p: [x, -0.02, z], s: [0.012, 0.11, 0.012] }))
    const rails = []
    for (let i = 1; i < line.length; i++) {
      const [ax, az] = line[i - 1], [bx, bz] = line[i]
      const len = Math.hypot(bx - ax, bz - az)
      rails.push({ p: [(ax + bx) / 2, 0.085, (az + bz) / 2], r: Math.atan2(-(bz - az), bx - ax), s: [len, 0.012, 0.016] })
    }
    const lamps = spotsAlong(coastLine(SAND + BOARDWALK - 0.1, 110), 2.2, 1.1).map(([x, z]) => ({ p: [x, -0.02, z], s: [1, 0.32, 1] }))
    const globes = lamps.map((l) => ({ p: [l.p[0], 0.31, l.p[2]] }))
    return { umbrellas, poles, towels, posts, rails, lamps, globes }
  }, [low])
  return (
    <group>
      <Many geometry={umbrellaTop} items={parts.umbrellas} castShadow>
        <meshStandardMaterial roughness={0.7} />
      </Many>
      <Many geometry={thinPole} items={parts.poles}>
        <meshStandardMaterial color="#e8e4da" roughness={0.6} />
      </Many>
      <Many geometry={towelGeo} items={parts.towels}>
        <meshStandardMaterial roughness={1} />
      </Many>
      <Many geometry={box} items={parts.posts}>
        <meshStandardMaterial color="#f2efe8" roughness={0.6} />
      </Many>
      <Many geometry={box} items={parts.rails}>
        <meshStandardMaterial color="#f2efe8" roughness={0.6} />
      </Many>
      <Many geometry={thinPole} items={parts.lamps}>
        <meshStandardMaterial color="#2e3a36" roughness={0.5} metalness={0.5} />
      </Many>
      <Many geometry={globeGeo} items={parts.globes}>
        <meshStandardMaterial color="#fff6e0" emissive="#ffd9a0" emissiveIntensity={0.6} roughness={0.3} />
      </Many>
    </group>
  )
}
const globeGeo = new THREE.SphereGeometry(0.03, 10, 8)

/** A wooden pier on posts, with two little kiosks. */
function Pier() {
  const planks = useMemo(() => { const t = planksTexture(); t.repeat.set(1, 6); return t }, [])
  const len = PIER_START - PIER_END
  const posts = useMemo(() => {
    const list = []
    for (let z = PIER_START - 0.5; z > PIER_END; z -= 0.7) for (const sx of [-1, 1]) list.push({ p: [PIER_X + sx * 0.42, -0.3, z], s: [0.05, 0.45, 0.05] })
    return list
  }, [])
  return (
    <group>
      <mesh position={[PIER_X, DECK - 0.05, (PIER_START + PIER_END) / 2]} castShadow receiveShadow>
        <boxGeometry args={[0.95, 0.05, len]} />
        <meshStandardMaterial map={planks} roughness={0.9} />
      </mesh>
      {/* wider deck at the end for the wheel */}
      <mesh position={[PIER_X, DECK - 0.05, PIER_END + 1.3]} castShadow receiveShadow>
        <boxGeometry args={[3.2, 0.05, 2.6]} />
        <meshStandardMaterial map={planks} roughness={0.9} />
      </mesh>
      <Many geometry={box} items={posts}>
        <meshStandardMaterial color="#5a4836" roughness={1} />
      </Many>
      {[[-0.95, '#e2533f'], [0.95, '#2a9d8f']].map(([dx, c]) => (
        <group key={dx} position={[PIER_X + dx, DECK, PIER_END + 2.3]}>
          <mesh geometry={box} scale={[0.36, 0.22, 0.3]} castShadow>
            <meshStandardMaterial color="#f4efe4" roughness={0.8} />
          </mesh>
          <mesh geometry={box} position-y={0.22} scale={[0.42, 0.04, 0.36]} castShadow>
            <meshStandardMaterial color={c} roughness={0.7} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

/** The big wheel: it turns slowly while its little cabins hang level. */
function BigWheel({ reduce }) {
  const wheel = useRef(), cabins = useRef()
  const spokes = useMemo(() => Array.from({ length: WHEEL.cars }, (_, i) => (i / WHEEL.cars) * Math.PI * 2), [])
  const colors = ['#e2533f', '#f2c14e', '#2a9d8f', '#3d6bd8', '#ef8a3c', '#f7f3ea']
  useFrame(({ clock }) => {
    const a = reduce ? 0.3 : clock.elapsedTime * 0.12
    if (wheel.current) wheel.current.rotation.z = a
    cabins.current?.children.forEach((c, i) => {
      const t = a + spokes[i]
      c.position.set(Math.cos(t) * WHEEL.r, Math.sin(t) * WHEEL.r - 0.08, 0)
    })
  })
  const steel = <meshStandardMaterial color="#f4f1ea" roughness={0.35} metalness={0.5} />
  return (
    <group position={[PIER_X, DECK + WHEEL.y, WHEEL.z]}>
      {/* the two A-frame legs */}
      {[-0.16, 0.16].map((z) => [-1, 1].map((sx) => (
        <mesh key={`${z}${sx}`} position={[sx * 0.36, -WHEEL.y / 2, z]} rotation-z={sx * 0.29} castShadow>
          <boxGeometry args={[0.05, WHEEL.y * 1.04, 0.05]} />
          {steel}
        </mesh>
      )))}
      <group ref={wheel}>
        {[-0.09, 0.09].map((z) => (
          <mesh key={z} position-z={z} castShadow>
            <torusGeometry args={[WHEEL.r, 0.022, 6, 48]} />
            {steel}
          </mesh>
        ))}
        {spokes.map((a, i) => (
          <mesh key={i} rotation-z={a} position={[Math.cos(a) * WHEEL.r / 2, Math.sin(a) * WHEEL.r / 2, 0]}>
            <boxGeometry args={[WHEEL.r, 0.012, 0.012]} />
            {steel}
          </mesh>
        ))}
        <mesh rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.08, 0.08, 0.3, 12]} />
          {steel}
        </mesh>
      </group>
      <group ref={cabins}>
        {spokes.map((a, i) => (
          <mesh key={i} castShadow>
            <boxGeometry args={[0.11, 0.1, 0.14]} />
            <meshStandardMaterial color={colors[i % colors.length]} roughness={0.5} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

/** A stone breakwater running out from the corner of the bay, with a lighthouse at its end. */
function Lighthouse({ reduce }) {
  const lamp = useRef()
  const cx = COAST_X + COAST_R, cz = COAST_Z + COAST_R
  const a = Math.PI * 1.25, out = 4.2
  const start = [cx + Math.cos(a) * COAST_R, cz + Math.sin(a) * COAST_R]
  const end = [start[0] + Math.cos(a) * out, start[1] + Math.sin(a) * out]
  useFrame(({ clock }) => {
    if (lamp.current && !reduce) lamp.current.material.emissiveIntensity = 0.8 + Math.max(0, Math.sin(clock.elapsedTime * 1.6)) * 1.6
  })
  return (
    <group>
      <mesh position={[(start[0] + end[0]) / 2, -0.02, (start[1] + end[1]) / 2]} rotation-y={-a} castShadow receiveShadow>
        <boxGeometry args={[out + 0.4, 0.16, 0.55]} />
        <meshStandardMaterial color="#8f887d" roughness={1} />
      </mesh>
      <group position={[end[0], 0.06, end[1]]}>
        <mesh position-y={0.7} castShadow>
          <cylinderGeometry args={[0.13, 0.19, 1.4, 16]} />
          <meshStandardMaterial color="#f6f3ec" roughness={0.6} />
        </mesh>
        {[0.35, 0.95].map((y) => (
          <mesh key={y} position-y={y}>
            <cylinderGeometry args={[0.176 - y * 0.04, 0.182 - y * 0.04, 0.18, 16]} />
            <meshStandardMaterial color="#c8372d" roughness={0.6} />
          </mesh>
        ))}
        <mesh ref={lamp} position-y={1.5}>
          <cylinderGeometry args={[0.1, 0.1, 0.18, 12]} />
          <meshStandardMaterial color="#fff3c8" emissive="#ffd27a" emissiveIntensity={1} roughness={0.2} />
        </mesh>
        <mesh position-y={1.66}>
          <coneGeometry args={[0.15, 0.16, 12]} />
          <meshStandardMaterial color="#c8372d" roughness={0.6} />
        </mesh>
      </group>
    </group>
  )
}

const hullGeo = (() => {
  // a simple pointed hull: a box with its front squeezed to a bow
  const g = new THREE.BoxGeometry(1, 1, 1, 4, 1, 1).translate(0, 0.5, 0)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i)
    if (x > 0.2) p.setZ(i, p.getZ(i) * (1 - (x - 0.2) / 0.3 * 0.95))
    if (p.getY(i) < 0.5) p.setZ(i, p.getZ(i) * 0.7)
  }
  g.computeVertexNormals()
  return g
})()
const sailGeo = (() => {
  const s = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0.2, 0), new THREE.Vector2(0, 0.42)])
  return new THREE.ShapeGeometry(s)
})()

/** Sailing boats drifting in slow loops, and a ferry crossing the bay. */
function Boats({ low, reduce }) {
  const hulls = useRef(), sails = useRef(), masts = useRef()
  const boats = useMemo(() => {
    const rand = seeded(71)
    const spots = [[-8, -22], [7, -22], [-25, -3], [-27, 9], [-26, -21], [15, -19], [-12, -26], [-30, 20]]
    return spots.slice(0, low ? 4 : 8).map(([x, z]) => ({
      path: makePath(roundedRect2(x, z, 1.6 + rand() * 2.2, 0.9 + rand() * 1.2), true),
      s0: rand() * 20, speed: 0.12 + rand() * 0.1, phase: rand() * 6,
    }))
  }, [low])
  const ferry = useRef()
  const ferryPath = useMemo(() => makePath([[PIER_X + 1.4, PIER_END - 0.6], [PIER_X + 9, PIER_END - 8], [PIER_X + 30, PIER_END - 16]]), [])
  const d = useMemo(() => new THREE.Object3D(), [])
  const p = useMemo(() => ({}), [])
  useFrame(({ clock }) => {
    if (!hulls.current) return
    const t = reduce ? 0 : clock.elapsedTime
    boats.forEach((b, i) => {
      b.path.at(b.s0 + t * b.speed, p)
      const bob = Math.sin(t * 1.3 + b.phase)
      d.position.set(p.x, -0.06 + bob * 0.01, p.z)
      d.rotation.set(bob * 0.04, p.h, 0.06 + bob * 0.03) // heel over a little in the wind
      d.scale.set(0.42, 0.06, 0.14)
      d.updateMatrix()
      hulls.current.setMatrixAt(i, d.matrix)
      d.scale.set(1, 1, 1)
      d.position.y += 0.06
      d.updateMatrix()
      sails.current.setMatrixAt(i, d.matrix)
      d.scale.set(0.008, 0.45, 0.008)
      d.updateMatrix()
      masts.current.setMatrixAt(i, d.matrix)
    })
    hulls.current.instanceMatrix.needsUpdate = sails.current.instanceMatrix.needsUpdate = masts.current.instanceMatrix.needsUpdate = true
    if (ferry.current) {
      // there and back: out for 60 seconds, back for 60
      const L = ferryPath.length, u = (t / 60) % 2
      const s = u < 1 ? L * smooth(u) : L * smooth(2 - u)
      ferryPath.at(s, p)
      ferry.current.position.set(p.x, -0.06 + Math.sin(t * 0.9) * 0.008, p.z)
      ferry.current.rotation.y = p.h + (u < 1 ? 0 : Math.PI)
    }
  })
  return (
    <group>
      <instancedMesh ref={hulls} args={[hullGeo, null, boats.length]} castShadow frustumCulled={false}>
        <meshStandardMaterial color="#f7f5ef" roughness={0.4} />
      </instancedMesh>
      <instancedMesh ref={sails} args={[sailGeo, null, boats.length]} frustumCulled={false}>
        <meshStandardMaterial color="#fffdf6" roughness={0.6} side={THREE.DoubleSide} />
      </instancedMesh>
      <instancedMesh ref={masts} args={[thinPole, null, boats.length]} frustumCulled={false}>
        <meshStandardMaterial color="#cfcac0" roughness={0.5} />
      </instancedMesh>
      <group ref={ferry}>
        <mesh geometry={hullGeo} scale={[1.1, 0.12, 0.32]} castShadow>
          <meshStandardMaterial color="#f4f1ea" roughness={0.5} />
        </mesh>
        <mesh geometry={box} position={[-0.08, 0.12, 0]} scale={[0.62, 0.12, 0.26]} castShadow>
          <meshStandardMaterial color="#ffffff" roughness={0.5} />
        </mesh>
        <mesh geometry={box} position={[-0.08, 0.16, 0]} scale={[0.63, 0.035, 0.265]}>
          <meshStandardMaterial color="#1f3d5c" roughness={0.2} metalness={0.4} />
        </mesh>
        <mesh geometry={box} position={[-0.25, 0.24, 0]} scale={[0.08, 0.1, 0.08]}>
          <meshStandardMaterial color="#c8372d" roughness={0.6} />
        </mesh>
      </group>
    </group>
  )
}

function smooth(u) { return u * u * (3 - 2 * u) }

/** An oval-ish loop around (x, z). */
function roundedRect2(x, z, rx, rz) {
  const pts = []
  for (let k = 0; k < 24; k++) {
    const a = -(k / 24) * Math.PI * 2
    pts.push([x + Math.cos(a) * rx, z + Math.sin(a) * rz])
  }
  return pts
}
