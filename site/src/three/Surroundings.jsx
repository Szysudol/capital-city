// Everything around the money towers: a coastal city on a sunny afternoon,
// with four districts (see DISTRICTS in theme.js). Every district gets the
// same core: paving and lawns, a ring road and avenue, street lamps and a park
// belt. The district you are in also gets traffic, people and its street signs;
// the others stay quiet, so the cost stays about the same as one district.
//
//   Nature    - trees, the park belts, fountains and ponds
//   Outskirts - the grid of ordinary streets and buildings across the island
//   Transit   - Downtown Bay's elevated train, station and subway entrances
//   Coast     - beach, boardwalk, sea, pier with the big wheel, lighthouse, boats
//   Landmarks - port, chip factories, data centres, lake, solar farm, stadium,
//               wind turbines and a rocket
//   Traffic   - cars, taxis, buses and people on the move

import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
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
import { lot, origin, SPACING } from './layout'
import { DISTRICTS, SCENE, STREETS } from '../theme'
import { useStore } from '../store'

export default function Surroundings({ low, reduce, portrait, district }) {
  const center = district.center
  return (
    <group>
      {DISTRICTS.map((d) => {
        const here = d.id === district.id
        if (low && !here) return null
        return (
          <group key={d.id} position={[d.center[0], 0, d.center[1]]}>
            <District />
            <Roads />
            <Lamps />
            <DistrictGreen low={low} reduce={reduce} active={here} />
          </group>
        )
      })}
      <RowSigns portrait={portrait} />
      <IslandTrees low={low} center={center} />
      <Outskirts low={low} center={center} />
      <Transit reduce={reduce} />
      <Coast low={low} reduce={reduce} />
      <Landmarks reduce={reduce} />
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
 * The two street names, "Where revenue goes" and "Where cash goes", as big
 * street signs on posts at the start of each row. The post is part of the 3D
 * city; the sign itself is a normal web element laid over it (RowSignLayer),
 * so it is always sharp and readable at any zoom. Each frame, SignTracker
 * works out where the top of each post is on screen and moves the sign there.
 */
// Wide screens: on a post at the left end of each row. Tall screens (where
// the city is turned): at the near end of each row, hanging below the towers.
const signSpot = (i, portrait) => {
  const row = STREETS[i].metrics
  if (portrait) return [lot(row.at(-1))[0] + SPACING * 0.62, lot(row[0])[1]]
  const [x0, z] = lot(row[0])
  return [x0 - SPACING * 0.72, z]
}
const SIGN_TOP = 0.85

function RowSigns({ portrait }) {
  return (
    <group>
      {!portrait && STREETS.map((street, i) => (
        <mesh key={street.id} geometry={box} position={[signSpot(i)[0] + origin.x, 0, signSpot(i)[1] + origin.z]} scale={[0.04, SIGN_TOP, 0.04]} castShadow>
          <meshStandardMaterial color="#2e3a36" roughness={0.4} metalness={0.6} />
        </mesh>
      ))}
      <SignTracker portrait={portrait} />
    </group>
  )
}

function SignTracker({ portrait }) {
  const v = useMemo(() => new THREE.Vector3(), [])
  useFrame(({ camera, size }) => {
    STREETS.forEach((_, i) => {
      const el = document.getElementById(`row-sign-${i}`)
      if (!el) return
      const [sx, sz] = signSpot(i, portrait)
      const x = sx + origin.x, z = sz + origin.z
      v.set(x, SIGN_TOP, z)
      if (portrait) v.set(-z, 0, x) // the city is turned on tall screens
      v.project(camera)
      const behind = v.z > 1
      el.style.transform = `translate3d(${((v.x + 1) / 2) * size.width}px, ${((1 - v.y) / 2) * size.height}px, 0)`
      el.style.visibility = behind ? 'hidden' : 'visible'
      el.classList.toggle('is-tall', portrait)
    })
  })
  return null
}

/** The street signs themselves, drawn over the city. */
export function RowSignLayer() {
  const selected = useStore((s) => s.selected || s.traveling)
  return (
    <div className="row-signs" aria-hidden="true">
      {STREETS.map((street, i) => (
        <div key={street.id} id={`row-sign-${i}`} className="row-sign-anchor">
          <div className={`row-sign row-${i} ${selected ? 'is-hidden' : ''}`}>
            <b>{street.title}</b>
            <span>{street.subtitle}</span>
          </div>
        </div>
      ))}
    </div>
  )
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
