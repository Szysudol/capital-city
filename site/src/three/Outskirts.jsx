// The ordinary city beyond the park belt: a grid of streets with lane
// markings, blocks of brick, sandstone, concrete and glass buildings (kept
// lower than the money towers), rooftop machinery and old water tanks, and
// parks with crossing footpaths.

import { useMemo } from 'react'
import * as THREE from 'three'
import Many from './Many'
import { box, farLayout, STREET, streetSegments } from './cityPlan'
import { backgroundFacade, roadTexture } from './textures'
import { glowAtNight } from './night'
import { SCENE } from '../theme'

const tankGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.13, 10).translate(0, 0.065, 0)
const tankRoof = new THREE.ConeGeometry(0.085, 0.07, 10).translate(0, 0.035, 0)

export default function Outskirts({ low, centers }) {
  const parts = useMemo(() => {
    const { blocks, buildings } = farLayout(low, centers)
    const pads = blocks.map((b) => ({ p: [b.x, -0.005, b.z], s: [3.6, 0.025, 3.6] }))
    const parks = blocks.filter((b) => b.park)
    const grass = parks.map((b) => ({ p: [b.x, 0.01, b.z], s: [3.3, 0.02, 3.3] }))
    const paths = parks.flatMap((b) => [
      { p: [b.x, 0.02, b.z], s: [3.3, 0.02, 0.22] },
      { p: [b.x, 0.02, b.z], s: [0.22, 0.02, 3.3] },
    ])
    const walls = buildings.map((b) => ({ p: [b.x, 0, b.z], s: [b.w, b.h, b.d], color: b.color }))
    const caps = buildings.map((b) => ({ p: [b.x, b.h, b.z], s: [b.w + 0.03, 0.025, b.d + 0.03] }))
    const units = buildings.filter((b) => b.roof === 'units').flatMap((b) => [
      { p: [b.x + b.w * 0.18, b.h, b.z - b.d * 0.1], s: [b.w * 0.3, 0.07, b.d * 0.25] },
      { p: [b.x - b.w * 0.22, b.h, b.z + b.d * 0.2], s: [0.12, 0.05, 0.12] },
    ])
    const tanks = buildings.filter((b) => b.roof === 'tank').map((b) => ({ p: [b.x + b.w * 0.2, b.h + 0.02, b.z + b.d * 0.15] }))
    const tankTops = tanks.map((t) => ({ p: [t.p[0], t.p[1] + 0.13, t.p[2]] }))
    return { pads, grass, paths, walls, caps, units, tanks, tankTops }
  }, [low, centers])

  const facade = useMemo(() => { const t = backgroundFacade(); t.repeat.set(1, 2); return t }, [])
  const facadeLit = useMemo(() => { const t = backgroundFacade(true); t.repeat.set(1, 2); return t }, [])

  return (
    <group>
      <Streets />
      <Many geometry={box} items={parts.pads} receiveShadow>
        <meshStandardMaterial color={SCENE.pavement} roughness={1} />
      </Many>
      <Many geometry={box} items={parts.grass} receiveShadow>
        <meshStandardMaterial color={SCENE.grass} roughness={1} />
      </Many>
      <Many geometry={box} items={parts.paths} receiveShadow>
        <meshStandardMaterial color="#d9cdb4" roughness={1} />
      </Many>
      <Many geometry={box} items={parts.walls} receiveShadow>
        <meshStandardMaterial map={facade} emissiveMap={facadeLit} emissive="#ffffff" emissiveIntensity={0} roughness={0.85} ref={(m) => glowAtNight(m, 1.1)} />
      </Many>
      <Many geometry={box} items={parts.caps}>
        <meshStandardMaterial color="#77716a" roughness={0.95} />
      </Many>
      <Many geometry={box} items={parts.units}>
        <meshStandardMaterial color="#a7a49e" roughness={0.6} metalness={0.3} />
      </Many>
      <Many geometry={tankGeo} items={parts.tanks}>
        <meshStandardMaterial color="#7d5c3f" roughness={1} />
      </Many>
      <Many geometry={tankRoof} items={parts.tankTops}>
        <meshStandardMaterial color="#4a3a2c" roughness={1} />
      </Many>
    </group>
  )
}

/** Asphalt with a dashed centre line on every street of the grid. */
function Streets() {
  const roads = useMemo(() => {
    const base = roadTexture()
    return streetSegments().map((r) => {
      const t = base.clone()
      t.repeat.set(1, r.len / STREET / 1.5)
      return { ...r, tex: t }
    })
  }, [])
  return roads.map((r, i) => (
    <mesh key={i} position={[r.x, 0.003, r.z]} rotation={[-Math.PI / 2, 0, r.alongX ? Math.PI / 2 : 0]} receiveShadow>
      <planeGeometry args={[STREET, r.len]} />
      <meshStandardMaterial map={r.tex} roughness={0.92} />
    </mesh>
  ))
}
