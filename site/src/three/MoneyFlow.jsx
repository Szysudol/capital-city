// "Follow the money": coins arc from the revenue tower into each building that
// revenue pays for (costs and profit), and from the operating-cash tower into
// capex, buybacks, dividends and acquisitions. Bigger flows get more coins.
// When a building is selected, only its own stream keeps flowing.

import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { STACKS, live } from './layout'
import { value, useStore } from '../store'

const coinGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.018, 18)
const dummy = new THREE.Object3D()
const p0 = new THREE.Vector3(), p1 = new THREE.Vector3(), p2 = new THREE.Vector3(), at = new THREE.Vector3()

export default function MoneyFlow({ year, color, low }) {
  const mesh = useRef()
  const selected = useStore((s) => s.selected)
  const total = low ? 40 : 84

  // Share the coins out between the streams: more money, more coins.
  const coins = useMemo(() => {
    const list = []
    let seed = 3
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
    for (const s of STACKS) {
      const src = value(year, s.anchor)
      if (!(src > 0)) continue
      const parts = s.parts.map((p) => ({ p, v: value(year, p) })).filter((x) => x.v > 0)
      const weight = parts.reduce((a, x) => a + Math.sqrt(x.v), 0)
      for (const x of parts) {
        const n = Math.max(2, Math.round((total / 2) * (Math.sqrt(x.v) / weight)))
        for (let i = 0; i < n; i++) list.push({ from: s.anchor, to: x.p, t0: rand(), speed: 0.22 + rand() * 0.1, spin: rand() * 6 })
      }
    }
    return list
  }, [year, total])

  const material = useMemo(() => new THREE.MeshStandardMaterial({ color, metalness: 0.55, roughness: 0.3, emissive: color, emissiveIntensity: 0.15 }), [color])

  useFrame(({ clock }) => {
    const m = mesh.current
    if (!m) return
    const time = clock.elapsedTime
    coins.forEach((c, i) => {
      const a = live[c.from], b = live[c.to]
      const show = a && b && b.h > 0.05 && (!selected || selected === c.to || selected === c.from)
      if (!show) {
        dummy.scale.setScalar(0)
      } else {
        const t = (c.t0 + time * c.speed) % 1
        p0.set(a.x, a.y + a.h + 0.25, a.z)
        p2.set(b.x, b.y + b.h + 0.3, b.z)
        const lift = 0.9 + p0.distanceTo(p2) * 0.3
        p1.copy(p0).add(p2).multiplyScalar(0.5)
        p1.y = Math.max(p0.y, p2.y) + lift
        // point on a curved arc between the two rooftops
        at.copy(p0).multiplyScalar((1 - t) * (1 - t)).addScaledVector(p1, 2 * (1 - t) * t).addScaledVector(p2, t * t)
        dummy.position.copy(at)
        dummy.rotation.set(Math.PI / 2, time * 3 + c.spin, 0)
        dummy.scale.setScalar(Math.sin(Math.PI * t) ** 0.6) // grow out of the roof, shrink into the next
      }
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
    })
    m.instanceMatrix.needsUpdate = true
  })

  if (!coins.length) return null
  return <instancedMesh key={coins.length} ref={mesh} args={[coinGeo, material, coins.length]} castShadow frustumCulled={false} />
}
