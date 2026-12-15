// What gives each district its character (Downtown Bay's pier, big wheel,
// lighthouse and train live in Coast.jsx and Transit.jsx):
//   Foundry Row (chips)            - a container port with cranes and a ship,
//                                    chip factories, cooling towers letting off steam
//   Cloud Heights (software & AI)  - data centres with spinning roof fans,
//                                    a lake with an island, a telecom tower
//   Launch Point (consumer & space) - a solar farm, wind turbines, a stadium,
//                                    and a rocket on its launch pad
// Only the landmarks of the district you are in are drawn; the rest of the
// island is hidden in haze. The life around them (car parks, people, trucks,
// fields, boats) is in Grounds.jsx.

import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import Many from './Many'
import { BOARDWALK, box, COAST_Z, groundOf, LAND_Z, SAND, ZONES } from './cityPlan'
import { seeded, waterNormals } from './textures'
import { Trees } from './Nature'

export default function Landmarks({ reduce, district }) {
  if (district === 'foundry') return <group><Pad zone="fabs" color={PAVED} /><Harbour /><Fabs reduce={reduce} /></group>
  if (district === 'heights') return <group><Pad zone="datacenters" color={PAVED} /><DataCenters reduce={reduce} /><Lake /><TelecomTower reduce={reduce} /></group>
  if (district === 'launch') {
    return (
      <group>
        <Pad zone="stadium" color={LAWN} /><Pad zone="turbines" color={MEADOW} /><Pad zone="rocket" color={MEADOW} />
        <SolarFarm /><Stadium /><WindTurbines reduce={reduce} /><LaunchPad reduce={reduce} />
      </group>
    )
  }
  return null
}

// The ground under each landmark area, so none of them stands on bare grey land.
const PAVED = '#bdb6a9', LAWN = '#7d9a52', MEADOW = '#8fa261'
function Pad({ zone, color }) {
  const [x0, z0, x1, z1] = groundOf(ZONES[zone])
  return (
    <mesh geometry={box} position={[(x0 + x1) / 2, -0.012, (z0 + z1) / 2]} scale={[x1 - x0 - 0.2, 0.025, z1 - z0 - 0.2]} receiveShadow>
      <meshStandardMaterial color={color} roughness={1} />
    </mesh>
  )
}

const mid = ([x0, z0, x1, z1]) => [(x0 + x1) / 2, (z0 + z1) / 2]

// ---------------- Foundry Row ----------------

// muted, weathered container colours, so the port doesn't shout over the towers
const CONTAINER = ['#a65a50', '#5a7a9c', '#c09a5e', '#628a6e', '#8a8f95', '#a57d62', '#d6d2c8', '#527680']

function Harbour() {
  const [x0, , x1] = ZONES.harbour
  const parts = useMemo(() => {
    const rand = seeded(81)
    const containers = []
    const stack = (x, z, n, y0 = 0.02) => {
      for (let k = 0; k < n; k++) containers.push({ p: [x, y0 + k * 0.245, z], s: [0.58, 0.24, 0.23], color: CONTAINER[Math.floor(rand() * CONTAINER.length)] })
    }
    // stacks on the quay
    for (let x = x0 + 1.2; x < x1 - 1; x += 0.64) for (const z of [-10.7, -10.45, -9.1, -8.85, -7.9]) if (rand() < 0.62) stack(x, z, 1 + Math.floor(rand() * 2))
    // and on the ship's deck
    for (let x = 70.5; x < 84; x += 0.64) for (const z of [-15.95, -15.7, -15.45, -15.2]) stack(x, z, 1 + Math.floor(rand() * 3), 0.45)
    return { containers }
  }, [x0, x1])
  const cranes = [69, 77.5, 86]
  return (
    <group>
      {/* the concrete quay, covering the beach along the port */}
      <mesh geometry={box} position={[(x0 + x1) / 2, -0.1, COAST_Z + (SAND + BOARDWALK) / 2 - 0.4]} scale={[x1 - x0 + 1, 0.13, SAND + BOARDWALK + 0.8]} receiveShadow>
        <meshStandardMaterial color="#a7a399" roughness={0.95} />
      </mesh>
      <mesh geometry={box} position={[(x0 + x1) / 2, -0.01, (LAND_Z + groundOf(ZONES.harbour)[3]) / 2]} scale={[x1 - x0, 0.02, groundOf(ZONES.harbour)[3] - LAND_Z]} receiveShadow>
        <meshStandardMaterial color="#b3aea4" roughness={0.95} />
      </mesh>
      <Many geometry={box} items={parts.containers} castShadow receiveShadow>
        <meshStandardMaterial roughness={0.7} metalness={0.2} />
      </Many>
      {/* the container ship, moored alongside */}
      <group position={[77, -0.05, -15.6]}>
        <mesh geometry={box} scale={[16, 0.5, 1.5]} castShadow>
          <meshStandardMaterial color="#1f2f45" roughness={0.6} />
        </mesh>
        <mesh geometry={box} position-y={-0.02} scale={[16.05, 0.12, 1.52]}>
          <meshStandardMaterial color="#9b2c22" roughness={0.7} />
        </mesh>
        <mesh geometry={box} position={[7, 0.5, 0]} scale={[1.2, 0.9, 1.3]} castShadow>
          <meshStandardMaterial color="#f2f0ea" roughness={0.6} />
        </mesh>
        <mesh geometry={box} position={[7.2, 1.4, 0]} scale={[0.25, 0.5, 0.25]}>
          <meshStandardMaterial color="#c8372d" roughness={0.6} />
        </mesh>
      </group>
      {/* ship-to-shore cranes */}
      {cranes.map((x) => (
        <group key={x} position={[x, 0.03, -13.1]}>
          {[-0.6, 0.6].flatMap((dx) => [-0.7, 0.7].map((dz) => (
            <mesh key={`${dx}${dz}`} geometry={box} position={[dx, 0, dz]} scale={[0.09, 1.8, 0.09]} castShadow>
              <meshStandardMaterial color="#d9a52b" roughness={0.5} metalness={0.3} />
            </mesh>
          )))}
          <mesh geometry={box} position={[0, 1.8, -1.6]} scale={[1.35, 0.16, 5.4]} castShadow>
            <meshStandardMaterial color="#d9a52b" roughness={0.5} metalness={0.3} />
          </mesh>
          <mesh geometry={box} position={[0, 1.55, -1.1]} scale={[0.36, 0.26, 0.36]}>
            <meshStandardMaterial color="#f2f0ea" roughness={0.5} />
          </mesh>
          <mesh geometry={box} position={[0, 1.2, -2.6]} scale={[0.015, 0.6, 0.015]}>
            <meshStandardMaterial color="#333" />
          </mesh>
        </group>
      ))}
    </group>
  )
}

/** A hyperbolic cooling tower, the classic power-station shape. */
const coolingGeo = (() => {
  const pts = []
  for (let i = 0; i <= 16; i++) {
    const y = (i / 16) * 2.3
    pts.push(new THREE.Vector2(0.42 * Math.sqrt(1 + ((y - 1.6) / 0.95) ** 2), y))
  }
  return new THREE.LatheGeometry(pts, 32)
})()
const puffGeo = new THREE.IcosahedronGeometry(1, 2)

function Fabs({ reduce }) {
  const [x0, z0, x1, z1] = ZONES.fabs
  const towers = [[x1 - 3.6, z0 + 3], [x1 - 2, z1 - 3]]
  const steam = useRef()
  const puffs = useMemo(() => towers.flatMap((p, t) => Array.from({ length: 6 }, (_, i) => ({ p, k: (i + t * 0.5) / 6 }))), [])
  useFrame(({ clock }) => {
    steam.current?.children.forEach((m, i) => {
      const { p, k } = puffs[i]
      const u = reduce ? k : (clock.elapsedTime * 0.09 + k) % 1
      m.position.set(p[0] + u * 1.2, 2.3 + u * 2.4, p[1] - u * 0.4)
      m.scale.setScalar(0.38 + u * 0.9)
      m.material.opacity = 0.6 * (1 - u) * Math.min(u * 6, 1)
    })
  })
  const halls = [
    { x: x0 + 3.6, z: z0 + 4.6, w: 6.2, d: 3.6, h: 0.75 },
    { x: x0 + 11, z: z0 + 4.6, w: 6, d: 3.6, h: 0.95 },
    { x: x0 + 7.4, z: z1 - 2.2, w: 12, d: 2.6, h: 0.6 },
    { x: x0 + 18.4, z: (z0 + z1) / 2, w: 5, d: 6.4, h: 0.8 },
  ]
  const ducts = useMemo(() => halls.flatMap((b) => Array.from({ length: Math.floor(b.w / 0.9) }, (_, i) => ({
    p: [b.x - b.w / 2 + 0.5 + i * 0.9, b.h, b.z - b.d * 0.2], s: [0.4, 0.14, 0.5],
  }))), [])
  return (
    <group>
      {halls.map((b, i) => (
        <group key={i} position={[b.x, 0, b.z]}>
          <mesh geometry={box} scale={[b.w, b.h, b.d]} castShadow receiveShadow>
            <meshStandardMaterial color="#eef0f1" roughness={0.6} />
          </mesh>
          <mesh geometry={box} position-y={b.h * 0.55} scale={[b.w + 0.02, 0.09, b.d + 0.02]}>
            <meshStandardMaterial color="#2f6db5" roughness={0.4} />
          </mesh>
        </group>
      ))}
      <Many geometry={box} items={ducts} castShadow>
        <meshStandardMaterial color="#b9bcc0" roughness={0.5} metalness={0.4} />
      </Many>
      {towers.map(([x, z]) => (
        <mesh key={x} geometry={coolingGeo} position={[x, 0, z]} castShadow receiveShadow>
          <meshStandardMaterial color="#d3cec4" roughness={0.9} side={THREE.DoubleSide} />
        </mesh>
      ))}
      <group ref={steam}>
        {puffs.map((_, i) => (
          <mesh key={i} geometry={puffGeo}>
            <meshStandardMaterial color="#ffffff" transparent opacity={0.5} roughness={1} depthWrite={false} />
          </mesh>
        ))}
      </group>
      {/* a tall striped chimney */}
      <group position={[x0 + 1.4, 0, z1 - 1]}>
        <mesh position-y={1.6}>
          <cylinderGeometry args={[0.1, 0.16, 3.2, 12]} />
          <meshStandardMaterial color="#e9e6df" roughness={0.7} />
        </mesh>
        {[2.6, 3.0].map((y) => (
          <mesh key={y} position-y={y}>
            <cylinderGeometry args={[0.112, 0.118, 0.2, 12]} />
            <meshStandardMaterial color="#c8372d" roughness={0.6} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

// ---------------- Cloud Heights ----------------

const fanGeo = new THREE.CylinderGeometry(0.17, 0.17, 0.06, 14).translate(0, 0.03, 0)
const bladeGeo = new THREE.BoxGeometry(0.3, 0.01, 0.05)

function DataCenters({ reduce }) {
  const [x0, z0, x1, z1] = ZONES.datacenters
  const zc = (z0 + z1) / 2
  const halls = [-7.4, 0, 7.4].map((dx) => ({ x: (x0 + x1) / 2 + dx, z: zc, w: 6.4, d: 2.8, h: 0.6 }))
  const fans = useMemo(() => halls.flatMap((b) => {
    const list = []
    for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) list.push({ p: [b.x - 2.6 + i * 1.04, b.h, b.z - 0.85 + j * 0.85] })
    return list
  }), [])
  const blades = useRef()
  const d = useMemo(() => new THREE.Object3D(), [])
  useFrame(({ clock }) => {
    if (!blades.current) return
    const a = reduce ? 0 : clock.elapsedTime * 4
    fans.forEach((f, i) => {
      for (let k = 0; k < 2; k++) {
        d.position.set(f.p[0], f.p[1] + 0.065, f.p[2])
        d.rotation.set(0, a + i + (k * Math.PI) / 2, 0)
        d.updateMatrix()
        blades.current.setMatrixAt(i * 2 + k, d.matrix)
      }
    })
    blades.current.instanceMatrix.needsUpdate = true
  })
  return (
    <group>
      {halls.map((b, i) => (
        <group key={i} position={[b.x, 0, b.z]}>
          <mesh geometry={box} scale={[b.w, b.h, b.d]} castShadow receiveShadow>
            <meshStandardMaterial color="#59616b" roughness={0.55} metalness={0.3} />
          </mesh>
          <mesh geometry={box} position-y={0.12} scale={[b.w + 0.01, 0.06, b.d + 0.01]}>
            <meshStandardMaterial color="#8fd0ff" emissive="#58b4ff" emissiveIntensity={0.5} roughness={0.3} />
          </mesh>
        </group>
      ))}
      <Many geometry={fanGeo} items={fans} castShadow>
        <meshStandardMaterial color="#2b3036" roughness={0.6} metalness={0.4} />
      </Many>
      <instancedMesh ref={blades} args={[bladeGeo, null, fans.length * 2]} frustumCulled={false}>
        <meshStandardMaterial color="#c9ced4" roughness={0.4} metalness={0.5} />
      </instancedMesh>
    </group>
  )
}

function Lake() {
  const [cx, cz] = mid(ZONES.lake)
  const water = useMemo(() => {
    const n = waterNormals()
    n.repeat.set(6, 6)
    return new THREE.MeshStandardMaterial({ color: '#2f7891', roughness: 0.06, metalness: 0.05, normalMap: n, normalScale: new THREE.Vector2(0.3, 0.3), envMapIntensity: 1.2 })
  }, [])
  const trees = useMemo(() => {
    const rand = seeded(91)
    const list = []
    for (let i = 0; i < 46; i++) {
      const a = rand() * Math.PI * 2, r = 1.08 + rand() * 0.18
      list.push({ x: cx + Math.cos(a) * 5.6 * r, z: cz + Math.sin(a) * 8.6 * r, kind: rand() < 0.4 ? 'conifer' : 'broadleaf', s: 1.2 + rand() * 0.4 })
    }
    for (let i = 0; i < 7; i++) list.push({ x: cx + 1 + (rand() - 0.5) * 1.4, z: cz + 2 + (rand() - 0.5) * 1.8, kind: 'conifer', s: 1.3 })
    const [a, b, c, d] = groundOf(ZONES.lake)
    return list.filter((t) => t.x < c - 0.3 && t.x > a + 0.3 && t.z > b + 0.3 && t.z < d - 0.3)
  }, [cx, cz])
  return (
    <group>
      <mesh geometry={box} position={[(groundOf(ZONES.lake)[0] + groundOf(ZONES.lake)[2]) / 2, -0.01, (groundOf(ZONES.lake)[1] + groundOf(ZONES.lake)[3]) / 2]}
        scale={[groundOf(ZONES.lake)[2] - groundOf(ZONES.lake)[0], 0.03, groundOf(ZONES.lake)[3] - groundOf(ZONES.lake)[1]]} receiveShadow>
        <meshStandardMaterial color="#6c8a43" roughness={1} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[cx, 0.03, cz]} scale={[5.9, 8.9, 1]}>
        <circleGeometry args={[1, 48]} />
        <meshStandardMaterial color="#d9cdb4" roughness={1} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[cx, 0.042, cz]} scale={[5.5, 8.5, 1]} material={water}>
        <circleGeometry args={[1, 48]} />
      </mesh>
      {/* the little island */}
      <mesh rotation-x={-Math.PI / 2} position={[cx + 1, 0.054, cz + 2]} scale={[1, 1.3, 1]}>
        <circleGeometry args={[1, 24]} />
        <meshStandardMaterial color="#6c8a43" roughness={1} />
      </mesh>
      {/* a wooden jetty */}
      <mesh geometry={box} position={[cx - 4.2, 0.03, cz - 3]} scale={[2, 0.05, 0.32]}>
        <meshStandardMaterial color="#9a7b55" roughness={0.9} />
      </mesh>
      <Trees spots={trees} seed={7} />
    </group>
  )
}

function TelecomTower({ reduce }) {
  const light = useRef()
  const [x, , , z] = ZONES.lake
  useFrame(({ clock }) => {
    if (light.current && !reduce) light.current.material.emissiveIntensity = clock.elapsedTime % 1.6 < 0.5 ? 3 : 0.2
  })
  return (
    <group position={[x + 1.3, 0, z - 1.4]}>
      <mesh position-y={2.2} castShadow>
        <cylinderGeometry args={[0.06, 0.16, 4.4, 12]} />
        <meshStandardMaterial color="#eeece6" roughness={0.6} />
      </mesh>
      <mesh position-y={3.3} castShadow>
        <cylinderGeometry args={[0.34, 0.26, 0.32, 20]} />
        <meshStandardMaterial color="#d9dde1" roughness={0.3} metalness={0.4} />
      </mesh>
      <mesh position-y={3.33}>
        <cylinderGeometry args={[0.345, 0.345, 0.08, 20]} />
        <meshStandardMaterial color="#26323b" roughness={0.1} metalness={0.6} />
      </mesh>
      <mesh position-y={4.9}>
        <cylinderGeometry args={[0.015, 0.03, 1.1, 6]} />
        <meshStandardMaterial color="#c8372d" roughness={0.5} />
      </mesh>
      <mesh ref={light} position-y={5.48}>
        <sphereGeometry args={[0.05, 10, 8]} />
        <meshStandardMaterial color="#ff4a3a" emissive="#ff2a1a" emissiveIntensity={2} />
      </mesh>
    </group>
  )
}

// ---------------- Launch Point ----------------

const panelGeo = new THREE.BoxGeometry(1.8, 0.025, 0.55)

function SolarFarm() {
  const [x0, z0, x1, z1] = ZONES.solar
  const g = groundOf(ZONES.solar)
  const panels = useMemo(() => {
    const list = []
    for (let x = x0 + 1.4; x < x1 - 1; x += 2.4) for (let z = z0 + 1; z < z1 - 0.5; z += 1.3) list.push({ p: [x, 0.22, z], r: [-0.45, 0, 0] })
    return list
  }, [x0, z0, x1, z1])
  return (
    <group>
      <mesh geometry={box} position={[(x0 + x1) / 2, -0.01, (g[1] + g[3]) / 2]} scale={[x1 - x0, 0.025, g[3] - g[1]]} receiveShadow>
        <meshStandardMaterial color="#8fa261" roughness={1} />
      </mesh>
      <Many geometry={panelGeo} items={panels} castShadow>
        <meshStandardMaterial color="#4a6a96" roughness={0.25} metalness={0.35} envMapIntensity={1.2} />
      </Many>
    </group>
  )
}

/** The stands, full of fans: dots of every colour over the seats. */
function crowdTexture() {
  const c = document.createElement('canvas')
  c.width = 512; c.height = 64
  const ctx = c.getContext('2d')
  const rand = seeded(12)
  ctx.fillStyle = '#b9675c'
  ctx.fillRect(0, 0, c.width, c.height)
  const colors = ['#f4f2ec', '#2f3e5a', '#e2533f', '#f2c230', '#2a9d8f', '#222222', '#d9cfba', '#2f6db5', '#c99b78']
  for (let i = 0; i < 2600; i++) {
    ctx.fillStyle = colors[Math.floor(rand() * colors.length)]
    ctx.fillRect(Math.floor(rand() * c.width), Math.floor(rand() * 56) + 4, 2, 2)
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = THREE.RepeatWrapping
  t.repeat.set(4, 1)
  return t
}

function Stadium() {
  const [cx, cz] = mid(ZONES.stadium)
  const crowd = useMemo(() => crowdTexture(), [])
  return (
    <group position={[cx - 0.8, 0, cz]} scale={[0.74, 0.75, 0.83]}>
      <mesh position-y={0.6} castShadow receiveShadow>
        <cylinderGeometry args={[5.8, 6, 1.2, 48, 1, true]} />
        <meshStandardMaterial color="#eeece6" roughness={0.6} side={THREE.DoubleSide} />
      </mesh>
      <mesh position-y={0.62} receiveShadow>
        <cylinderGeometry args={[5.7, 3.4, 1.1, 48, 1, true]} />
        <meshStandardMaterial map={crowd} roughness={0.85} side={THREE.DoubleSide} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.04}>
        <circleGeometry args={[3.45, 40]} />
        <meshStandardMaterial color="#4f8f3a" roughness={1} />
      </mesh>
      <mesh geometry={box} position-y={0.05} scale={[3.8, 0.01, 2.4]}>
        <meshStandardMaterial color="#5ea044" roughness={1} />
      </mesh>
      <mesh geometry={box} position-y={0.055} scale={[0.04, 0.01, 2.4]}>
        <meshStandardMaterial color="#ffffff" roughness={1} />
      </mesh>
      <mesh position-y={1.22} rotation-x={Math.PI / 2}>
        <torusGeometry args={[5.85, 0.08, 6, 64]} />
        <meshStandardMaterial color="#c9ced4" roughness={0.4} metalness={0.5} />
      </mesh>
      {[45, 135, 225, 315].map((deg) => {
        const a = (deg * Math.PI) / 180
        return (
          <group key={deg} position={[Math.cos(a) * 6.3, 0, Math.sin(a) * 6.3]}>
            <mesh geometry={box} scale={[0.08, 2.4, 0.08]} castShadow>
              <meshStandardMaterial color="#9aa0a6" roughness={0.5} metalness={0.5} />
            </mesh>
            <mesh geometry={box} position-y={2.4} scale={[0.4, 0.22, 0.12]} rotation-y={-a}>
              <meshStandardMaterial color="#fffbe8" emissive="#fff2c8" emissiveIntensity={0.8} />
            </mesh>
          </group>
        )
      })}
    </group>
  )
}

function WindTurbines({ reduce }) {
  const [x0, z0, x1, z1] = ZONES.turbines
  const spots = useMemo(() => {
    const list = []
    for (let z = z0 + 3; z < z1 - 2; z += 7.6) list.push([(x0 + x1) / 2 + (list.length % 2 ? 1.4 : -1.4), z])
    return list
  }, [x0, z0, x1, z1])
  const rotors = useRef([])
  useFrame(({ clock }) => {
    rotors.current.forEach((r, i) => { if (r) r.rotation.x = reduce ? i : clock.elapsedTime * 1.1 + i })
  })
  return spots.map(([x, z], i) => (
    <group key={i} position={[x, 0, z]}>
      <mesh position-y={1.7} castShadow>
        <cylinderGeometry args={[0.05, 0.09, 3.4, 10]} />
        <meshStandardMaterial color="#f4f3ef" roughness={0.5} />
      </mesh>
      <mesh geometry={box} position={[0.05, 3.36, 0]} scale={[0.36, 0.14, 0.14]} castShadow>
        <meshStandardMaterial color="#f4f3ef" roughness={0.5} />
      </mesh>
      <group ref={(el) => (rotors.current[i] = el)} position={[-0.16, 3.43, 0]}>
        {[0, 1, 2].map((k) => (
          <group key={k} rotation-x={(k * Math.PI * 2) / 3}>
            <mesh position-y={0.75} castShadow>
              <boxGeometry args={[0.03, 1.5, 0.09]} />
              <meshStandardMaterial color="#f4f3ef" roughness={0.5} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  ))
}

function LaunchPad({ reduce }) {
  const [cx, cz] = mid(ZONES.rocket)
  const beacon = useRef()
  useFrame(({ clock }) => {
    if (beacon.current && !reduce) beacon.current.material.emissiveIntensity = clock.elapsedTime % 1.4 < 0.45 ? 3 : 0.2
  })
  return (
    <group position={[cx, 0, cz]}>
      <mesh position-y={0.04} receiveShadow>
        <cylinderGeometry args={[2.4, 2.6, 0.1, 40]} />
        <meshStandardMaterial color="#c9c4ba" roughness={0.95} />
      </mesh>
      <mesh geometry={box} position={[0, 0.06, 1.6]} scale={[1, 0.04, 1.8]}>
        <meshStandardMaterial color="#3a3a3a" roughness={1} />
      </mesh>
      {/* the rocket */}
      <group position-y={0.12}>
        <mesh position-y={1.7} castShadow>
          <cylinderGeometry args={[0.24, 0.24, 3.4, 20]} />
          <meshStandardMaterial color="#f5f4f0" roughness={0.4} />
        </mesh>
        <mesh position-y={2.4}>
          <cylinderGeometry args={[0.245, 0.245, 0.18, 20]} />
          <meshStandardMaterial color="#202224" roughness={0.5} />
        </mesh>
        <mesh position-y={3.75} castShadow>
          <coneGeometry args={[0.24, 0.7, 20]} />
          <meshStandardMaterial color="#f5f4f0" roughness={0.4} />
        </mesh>
        {[0, 1, 2, 3].map((k) => (
          <mesh key={k} geometry={box} rotation-y={(k * Math.PI) / 2} position={[Math.cos((k * Math.PI) / 2) * 0.3, 0, -Math.sin((k * Math.PI) / 2) * 0.3]} scale={[0.2, 0.5, 0.03]} castShadow>
            <meshStandardMaterial color="#202224" roughness={0.5} />
          </mesh>
        ))}
      </group>
      {/* the service tower beside it */}
      <mesh geometry={box} position={[0.9, 0.1, 0]} scale={[0.5, 4, 0.5]} castShadow>
        <meshStandardMaterial color="#8a2b22" roughness={0.7} metalness={0.3} />
      </mesh>
      <mesh geometry={box} position={[0.55, 3, 0]} scale={[0.5, 0.08, 0.12]}>
        <meshStandardMaterial color="#8a2b22" roughness={0.7} metalness={0.3} />
      </mesh>
      <mesh ref={beacon} position={[0.9, 4.16, 0]}>
        <sphereGeometry args={[0.06, 10, 8]} />
        <meshStandardMaterial color="#ff4a3a" emissive="#ff2a1a" emissiveIntensity={2} />
      </mesh>
      {/* the hangar, and the wide crawler road the rocket is rolled out on */}
      <mesh geometry={box} position={[-6.5, 0, -1.5]} scale={[4, 1.2, 3]} castShadow receiveShadow>
        <meshStandardMaterial color="#e4e2dc" roughness={0.6} />
      </mesh>
      <mesh geometry={box} position={[-6.5, 1.0, 0.02]} scale={[2.2, 0.9, 0.02]}>
        <meshStandardMaterial color="#8d9196" roughness={0.6} metalness={0.3} />
      </mesh>
      <mesh geometry={box} position={[-3.1, 0, -0.6]} scale={[3, 0.03, 1.1]} receiveShadow>
        <meshStandardMaterial color="#c9c4ba" roughness={0.95} />
      </mesh>
      {/* fuel tanks and the control building */}
      {[[4.6, -2.2], [5.6, -2.2]].map(([x, z]) => (
        <mesh key={x} position={[x, 0.42, z]} castShadow>
          <sphereGeometry args={[0.42, 20, 14]} />
          <meshStandardMaterial color="#f2f1ec" roughness={0.4} metalness={0.2} />
        </mesh>
      ))}
      <mesh geometry={box} position={[5.1, 0, -2.2]} scale={[2.4, 0.06, 1.2]} receiveShadow>
        <meshStandardMaterial color="#c9c4ba" roughness={0.95} />
      </mesh>
      <mesh geometry={box} position={[7.5, 0, 2.4]} scale={[2.2, 0.55, 1.2]} castShadow receiveShadow>
        <meshStandardMaterial color="#e9e6df" roughness={0.6} />
      </mesh>
      <mesh geometry={box} position={[7.5, 0.55, 2.4]} scale={[2.2, 0.08, 1.2]}>
        <meshStandardMaterial color="#2e4b6b" roughness={0.3} metalness={0.4} />
      </mesh>
    </group>
  )
}
