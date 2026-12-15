// One building in the city. Its height is the dollar value of one metric; its
// shape, colours and windows follow the company's style. When the period
// changes it smoothly grows or shrinks. A sign on the roof shows the metric's
// icon, value and name on its front and back; it stays fixed in the city.

import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { easing } from 'maath'
import * as THREE from 'three'
import { facadeTexture, signTexture } from './textures'
import { SCENE } from '../theme'
import { useStore } from '../store'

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

// Crown (the top of the building) per style, and how tall it is.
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
const CROWN_H = { dome: 0.22, spire: 0.75, slant: 0.42, stepped: 0.26, flat: 0.12 }

export default function Building({ metric, value, height, position, style, reduce, signTurn = 0 }) {
  const group = useRef(), lower = useRef(), upper = useRef(), band = useRef(), crownRef = useRef(), sign = useRef()
  const hovered = useStore((s) => s.hovered === metric)
  const selected = useStore((s) => s.selected === metric)
  const anySelected = useStore((s) => s.selected !== null)
  const { hover, select } = useStore.getState()
  const missing = value == null
  const hasBand = style.shape !== 'round' && style.shape !== 'tapered'
  const target = missing ? 0 : Math.max(height, 0.06)

  // Materials for this building (its own copies so it can dim and highlight on its own).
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
  useEffect(() => signParts.draw(value), [signParts, value])
  useEffect(() => {
    mats.accent.color.set(value < 0 ? SCENE.loss : style.accent)
  }, [value, mats, style])

  // Every material that fades out when another building is selected.
  const fading = useMemo(() => [...new Set([mats.lower, mats.upper, mats.facade, mats.glass, mats.accent, ...signParts.materials])], [mats, signParts])

  useFrame((_, dt) => {
    const g = group.current
    if (!g) return
    // 1. Height: ease towards the new value
    const anim = lower.current.userData
    if (reduce) anim.h = target
    else easing.damp(anim, 'h', target, 0.4, dt)
    const H = anim.h
    const split = H > 0.5 ? 0.72 : 1
    const w2 = WIDTH * SETBACK
    lower.current.scale.set(WIDTH, Math.max(H * split, 0.0001), WIDTH)
    upper.current.visible = split < 1
    upper.current.position.y = H * split
    upper.current.scale.set(w2, Math.max(H * (1 - split), 0.0001), w2)
    band.current.position.y = Math.max(H * split - 0.03, 0)
    band.current.visible = hasBand && H > 0.15
    // roof details shrink on short buildings so they stay in proportion
    const crownScale = Math.min(Math.max(H / 1.4, 0.3), 1)
    crownRef.current.position.y = H
    crownRef.current.scale.setScalar(crownScale)
    crownRef.current.visible = !missing && H > 0.04
    sign.current.position.y = (missing ? 0.12 : H + CROWN_H[style.crown] * crownScale) + 0.16 + SIGN_H / 2
    // windows repeat to match the size of each part
    mats.lowerMap.repeat.set(1.4, H * split * 2.2)
    mats.upperMap.repeat.set(1.1, H * (1 - split) * 2.2)

    // 2. Lift when hovered/selected; fade the others when one is selected
    const lift = selected ? 0.3 : hovered ? 0.12 : 0
    if (reduce) g.position.y = lift
    else easing.damp(g.position, 'y', lift, 0.15, dt)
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
    <group position={position} onPointerOver={onOver} onPointerOut={onOut} onClick={onClick}>
      <mesh geometry={slab} material={mats.slab} receiveShadow />
      {missing && (
        <lineSegments geometry={outline} position-y={0.06}>
          <lineBasicMaterial color="#9a9890" />
        </lineSegments>
      )}
      <group position-y={0.05}>
      <group ref={group}>
        <mesh ref={lower} geometry={SHAFT[style.shape]} material={mats.lower} castShadow receiveShadow userData={{ h: 0 }} />
        <mesh ref={upper} geometry={SHAFT[style.shape]} material={mats.upper} castShadow receiveShadow />
        <mesh ref={band} geometry={unitBox} material={mats.accent} scale={[WIDTH + 0.02, 0.05, WIDTH + 0.02]} />
        <group ref={crownRef}>
          <Crown crown={style.crown} mats={mats} />
        </group>
        <group ref={sign} rotation-y={signTurn}>
          <mesh material={signParts.materials} castShadow>
            <boxGeometry args={[SIGN_W, SIGN_H, SIGN_W * 0.5]} />
          </mesh>
          <mesh material={mats.facade} position-y={-SIGN_H / 2 - 0.16} scale={[0.04, 0.16, 0.04]} geometry={unitBox} />
        </group>
      </group>
      </group>
    </group>
  )
}
