// The block the city stands on, cut open like layers of rock. Each layer is one
// year of the company's history, as thick as that year's revenue, newest on
// top. As the time machine moves forward, new layers settle in; going back,
// they melt away.

import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { easing } from 'maath'
import * as THREE from 'three'
import { SCENE } from '../theme'
import { CITY_D, CITY_W } from './layout'

const W = CITY_W + 0.6, D = CITY_D + 0.6
const unit = new THREE.BoxGeometry(1, 1, 1)
const neutral = new THREE.Color('#ece8df')

function shadowTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')
  const grad = g.createRadialGradient(64, 64, 10, 64, 64, 64)
  grad.addColorStop(0, 'rgba(30,35,50,0.30)')
  grad.addColorStop(1, 'rgba(30,35,50,0)')
  g.fillStyle = grad
  g.fillRect(0, 0, 128, 128)
  return new THREE.CanvasTexture(c)
}

export default function Plinth({ company, period, style, reduce }) {
  const refs = useRef([])
  const shadow = useRef()
  const years = company?.annual ?? []
  const current = period?.slice(0, 4)
  const maxRev = Math.max(...years.map((y) => y.metrics.revenue?.value ?? 0), 1)

  // A soft palette made from the company's colours, so each company's rock looks like its own.
  const colors = useMemo(() => {
    const mix = (c, k) => new THREE.Color(c).lerp(neutral, k)
    return [mix(style.facade, 0.45), mix(style.glass, 0.55), mix(style.facade, 0.7), mix(style.accent, 0.72), mix('#bdb6a8', 0.3)]
  }, [style])
  const mats = useMemo(() => colors.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 })), [colors])
  const shadowTex = useMemo(shadowTexture, [])

  const goals = years.map((y) => (y.key <= current ? 0.05 + 0.24 * ((y.metrics.revenue?.value ?? 0) / maxRev) : 0))
  const anim = useRef({})

  useFrame((_, dt) => {
    let top = -0.08 // just under the paving
    for (let i = years.length - 1; i >= 0; i--) {
      const m = refs.current[i]
      if (!m) continue
      const a = anim.current
      a[i] ??= 0
      if (reduce) a[i] = goals[i]
      else easing.damp(a, i, goals[i], 0.35, Math.min(dt, 1 / 30))
      const t = a[i]
      m.visible = t > 0.003
      m.scale.set(W, Math.max(t, 0.0001), D)
      m.position.y = top - t / 2
      top -= t
    }
    if (shadow.current) shadow.current.position.y = top - 0.02
  })

  return (
    <group>
      {/* paving on top */}
      <mesh geometry={unit} scale={[W, 0.08, D]} position-y={-0.04} receiveShadow>
        <meshStandardMaterial color={SCENE.ground} roughness={1} />
      </mesh>
      {years.map((y, i) => (
        <mesh key={y.key} ref={(el) => (refs.current[i] = el)} geometry={unit} material={mats[i % mats.length]} receiveShadow castShadow />
      ))}
      <mesh ref={shadow} rotation-x={-Math.PI / 2} scale={[W * 1.5, D * 1.9, 1]}>
        <planeGeometry />
        <meshBasicMaterial map={shadowTex} transparent depthWrite={false} />
      </mesh>
    </group>
  )
}
