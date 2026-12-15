// One building in the city. Its height is the dollar value of one metric; its
// shape, colours and windows follow the company's style. It springs to new
// heights (with a little bounce), rises in a wave when the company changes,
// and in "Stack it up" view it lifts off its lot and flies over to stack up
// beside the tower it is a piece of. A sign on the roof shows its icon, value
// and name.

import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { easing } from 'maath'
import * as THREE from 'three'
import { facadeTexture, signTexture } from './textures'
import { SCENE } from '../theme'
import { useStore } from '../store'
import { live, lot, stackOf, stackSpot } from './layout'

// ---------- Shared shapes (built once). All have their base at y = 0. ----------
const unitBox = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0)
const unitCylinder = new THREE.CylinderGeometry(0.5, 0.5, 1, 32).translate(0, 0.5, 0)
const unitTaper = new THREE.CylinderGeometry(0.707 * 0.72, 0.707, 1, 4, 1).rotateY(Math.PI / 4).translate(0, 0.5, 0)
const unitRounded = (() => {
  const s = new THREE.Shape(), r = 0.16, h = 0.5
  s.moveTo(-h + r, -h)
  s.lineTo(h - r, -h); s.quadraticCurveTo(h, -h, h, -h + r)
  s.lineTo(h, h - r); s.quadraticCurveTo(h, h, h - r, h)
  s.lineTo(-h + r, h); s.quadraticCurveTo(-h, h, -h, h - r)
  s.lineTo(-h, -h + r); s.quadraticCurveTo(-h, -h, -h + r, -h)
  const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false, curveSegments: 6 })
  g.rotateX(-Math.PI / 2)
  return g
})()
const slant = (() => {
  const s = new THREE.Shape()
  s.moveTo(-0.5, 0); s.lineTo(0.5, 0); s.lineTo(0.5, 0.12); s.lineTo(-0.5, 0.42); s.closePath()
  return new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5)
})()
const dome = new THREE.SphereGeometry(0.5, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2)
const cone = new THREE.ConeGeometry(0.16, 0.7, 4).translate(0, 0.35, 0)
const mast = new THREE.CylinderGeometry(0.012, 0.012, 0.5, 6).translate(0, 0.25, 0)
const slab = new THREE.BoxGeometry(1.18, 0.05, 1.18).translate(0, 0.025, 0)
const outline = new THREE.EdgesGeometry(new THREE.BoxGeometry(0.9, 0.02, 0.9))

const SHAFT = { rounded: unitRounded, box: unitBox, round: unitCylinder, tapered: unitTaper, wedge: unitBox }
const WIDTH = 0.86, SETBACK = 0.7, SIGN_W = 0.92, SIGN_H = 0.36
const CROWN_H = { dome: 0.22, spire: 0.75, slant: 0.42, stepped: 0.26, flat: 0.12 }

function Crown({ crown, mats }) {
  if (crown === 'dome') return <mesh geometry={dome} material={mats.glass} scale={[0.66, 0.4, 0.66]} castShadow />
  if (crown === 'spire') return (
    <group>
      <mesh geometry={cone} material={mats.facade} castShadow />
      <mesh geometry={mast} material={mats.accent} position-y={0.6} />
    </group>
  )
  if (crown === 'slant') return <mesh geometry={slant} material={mats.facade} scale={[WIDTH * SETBACK, 1, WIDTH * SETBACK]} castShadow />
  if (crown === 'stepped') return (
    <group>
      <mesh geometry={unitBox} material={mats.facade} scale={[0.5, 0.14, 0.5]} castShadow />
      <mesh geometry={unitBox} material={mats.accent} scale={[0.3, 0.1, 0.3]} position-y={0.14} castShadow />
    </group>
  )
  return <mesh geometry={unitBox} material={mats.facade} scale={[0.36, 0.1, 0.3]} position={[0.1, 0, -0.05]} castShadow />
}

/** A spring: moves s[key] towards target with a little overshoot, like a real object. */
function spring(s, key, target, dt, stiffness = 140, damping = 17) {
  const v = s[`v_${key}`] ?? 0
  const nv = v + ((target - s[key]) * stiffness - v * damping) * dt
  s[`v_${key}`] = nv
  s[key] += nv * dt
}

export default function Building({ metric, value, height, style, reduce, portrait, order, ticker }) {
  const root = useRef(), lower = useRef(), upper = useRef(), band = useRef(), crownRef = useRef(), sign = useRef()
  const hovered = useStore((s) => s.hovered === metric)
  const selected = useStore((s) => s.selected === metric)
  const anySelected = useStore((s) => s.selected !== null)
  const stacked = useStore((s) => s.stacked)
  const { hover, select } = useStore.getState()
  const missing = value == null
  const hasBand = style.shape !== 'round' && style.shape !== 'tapered'
  const [homeX, homeZ] = lot(metric)
  const stack = stackOf(metric)
  const canStack = !!stack && value > 0
  const target = missing ? 0 : Math.max(height, 0.06)

  // Animation state lives here (not in React state) so it can change every frame cheaply.
  const anim = useMemo(() => ({ h: 0, x: homeX, z: homeZ, y: 0, lift: 0, startAt: 0 }), [homeX, homeZ])

  // Rise in a wave whenever the company changes (and on first load).
  useEffect(() => { anim.startAt = performance.now() / 1000 + (reduce ? 0 : 0.25 + order * 0.07) }, [ticker, anim, order, reduce])
  // A little bounce when tapped.
  useEffect(() => { if (selected && !reduce) anim.v_h = (anim.v_h ?? 0) + 2.5 }, [selected, anim, reduce])

  const mats = useMemo(() => {
    const tex = facadeTexture(style)
    const lowerMap = tex.clone(), upperMap = tex.clone()
    const make = (color, map) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.05, ...(map && { map }) })
    return {
      lowerMap, upperMap,
      lower: make('#ffffff', lowerMap),
      upper: make('#ffffff', upperMap),
      facade: make(style.facade),
      glass: new THREE.MeshStandardMaterial({ color: style.glass, roughness: 0.15, metalness: 0.3 }),
      accent: make(style.accent),
      slab: make(SCENE.plaza),
    }
  }, [style])
  const signParts = useMemo(() => {
    const s = signTexture(metric, style)
    const face = new THREE.MeshBasicMaterial({ map: s.texture, toneMapped: false })
    const cap = new THREE.MeshStandardMaterial({ color: style.sign })
    return { ...s, materials: [cap, cap, cap, cap, face, face] } // text on the front and back
  }, [metric, style])
  useEffect(() => {
    signParts.draw(value)
    document.fonts?.ready.then(() => signParts.draw(value)) // redraw once the web font has loaded
  }, [signParts, value])
  useEffect(() => { mats.accent.color.set(value < 0 ? SCENE.loss : style.accent) }, [value, mats, style])
  const fading = useMemo(() => [...new Set([mats.lower, mats.upper, mats.facade, mats.glass, mats.accent, ...signParts.materials])], [mats, signParts])

  useFrame((_, rawDt) => {
    if (!root.current) return
    const dt = Math.min(rawDt, 1 / 30)
    const waiting = performance.now() / 1000 < anim.startAt
    const isStacked = stacked && canStack

    // 1. Height (springy), and where the building stands
    const goal = waiting ? 0 : target
    if (reduce) anim.h = goal
    else spring(anim, 'h', goal, dt)
    const H = Math.max(anim.h, 0)

    let gx = homeX, gz = homeZ, gy = 0
    if (isStacked) {
      ;[gx, gz] = stackSpot(metric)
      for (const p of stack.parts) {
        if (p === metric) break
        if (live[p]?.stackable) gy += live[p].h
      }
    }
    if (reduce) { anim.x = gx; anim.z = gz; anim.y = gy }
    else { spring(anim, 'x', gx, dt, 60, 13); spring(anim, 'z', gz, dt, 60, 13); spring(anim, 'y', gy, dt, 80, 15) }
    const lift = selected ? 0.3 : hovered ? 0.12 : 0
    if (reduce) anim.lift = lift
    else easing.damp(anim, 'lift', lift, 0.15, dt)
    root.current.position.set(anim.x, anim.y + anim.lift, anim.z)
    live[metric] = { h: H, x: anim.x, y: anim.y + anim.lift, z: anim.z, stackable: isStacked }

    // 2. Shape: lower block, set-back upper tier, accent band, crown
    const away = Math.hypot(anim.x - homeX, anim.z - homeZ) > 0.05 || anim.y > 0.02
    const split = H > 0.5 && !isStacked ? 0.72 : 1
    const w1 = isStacked ? 0.8 : WIDTH, w2 = WIDTH * SETBACK
    // stacked pieces leave a thin seam so you can tell them apart
    lower.current.scale.set(w1, Math.max(H * split - (isStacked ? Math.min(0.04, H * 0.3) : 0), 0.0001), w1)
    upper.current.visible = split < 1
    upper.current.position.y = H * split
    upper.current.scale.set(w2, Math.max(H * (1 - split), 0.0001), w2)
    band.current.position.y = Math.max(H * split - 0.03, 0)
    band.current.visible = hasBand && H > 0.15
    band.current.scale.set(w1 + 0.02, 0.05, w1 + 0.02)
    const crownScale = Math.min(Math.max(H / 1.4, 0.3), 1)
    crownRef.current.position.y = H
    crownRef.current.scale.setScalar(crownScale)
    crownRef.current.visible = !missing && H > 0.04 && !isStacked && !away
    mats.lowerMap.repeat.set(1.4, H * split * 2.2)
    mats.upperMap.repeat.set(1.1, H * (1 - split) * 2.2)

    // 3. Sign: on the roof normally; beside the piece when stacked
    if (isStacked || (away && canStack)) {
      const side = 0.95
      sign.current.position.set(portrait ? 0 : side, H / 2, portrait ? -side : 0)
      sign.current.scale.setScalar(0.72)
    } else {
      sign.current.position.set(0, (missing ? 0.12 : H + CROWN_H[style.crown] * crownScale) + 0.16 + SIGN_H / 2, 0)
      sign.current.scale.setScalar(1)
    }

    // 4. Fade the others when one building is selected
    const opacity = anySelected && !selected ? 0.22 : 1
    for (const mat of fading) {
      if (reduce) mat.opacity = opacity
      else easing.damp(mat, 'opacity', opacity, 0.2, dt)
      const see = mat.opacity < 0.99
      if (mat.transparent !== see) { mat.transparent = see; mat.needsUpdate = true }
    }
  })

  const onOver = (e) => { e.stopPropagation(); hover(metric); document.body.style.cursor = 'pointer' }
  const onOut = () => { hover(null); document.body.style.cursor = '' }
  const onClick = (e) => { e.stopPropagation(); select(selected ? null : metric) }

  return (
    <group>
      {/* the lot stays put, even when the building flies off to a stack */}
      <mesh geometry={slab} material={mats.slab} position={[homeX, 0, homeZ]} receiveShadow />
      {missing && (
        <lineSegments geometry={outline} position={[homeX, 0.06, homeZ]}>
          <lineBasicMaterial color="#9a9890" />
        </lineSegments>
      )}
      <group ref={root} onPointerOver={onOver} onPointerOut={onOut} onClick={onClick}>
        <group position-y={0.05}>
          <mesh ref={lower} geometry={SHAFT[style.shape]} material={mats.lower} castShadow receiveShadow />
          <mesh ref={upper} geometry={SHAFT[style.shape]} material={mats.upper} castShadow receiveShadow />
          <mesh ref={band} geometry={unitBox} material={mats.accent} />
          <group ref={crownRef}>
            <Crown crown={style.crown} mats={mats} />
          </group>
          <group ref={sign}>
            <group rotation-y={portrait ? Math.PI / 2 : 0}>
              <mesh material={signParts.materials} castShadow>
                <boxGeometry args={[SIGN_W, SIGN_H, SIGN_W * 0.5]} />
              </mesh>
            </group>
          </group>
        </group>
      </group>
    </group>
  )
}
