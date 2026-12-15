// One tower in the city. Its height is the dollar value of one item. Every
// company gets the same modern skyscraper (stone lobby, glass curtain wall,
// corner fins, a set-back upper tier, a lit crown and a rooftop plant room);
// only the colours change. It springs to new heights, rises in a wave when the
// company changes, and in "Stack it up" view it flies over to stack beside the
// tower it is a piece of. A label floats above it, fixed in place.

import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { easing } from 'maath'
import * as THREE from 'three'
import { curtainWall, FLOORS_PER_TILE, labelTexture, lobbyTexture } from './textures'
import { SCENE } from '../theme'
import { useStore } from '../store'
import { live, lot, stackOf, stackSpot } from './layout'

// ---------- Shared shapes (built once). All have their base at y = 0. ----------
const box = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0)
const antenna = new THREE.CylinderGeometry(0.008, 0.012, 1, 6).translate(0, 0.5, 0)
const plane = new THREE.PlaneGeometry(1, 1)
const outline = new THREE.EdgesGeometry(new THREE.BoxGeometry(0.9, 0.02, 0.9))

const LOT = 1.18              // the stone plaza under each tower
const PODIUM_W = 0.94, LOWER_W = 0.8, UPPER_W = 0.64
const FLOOR_H = 0.1           // one storey
const FIN = 0.045             // corner fin thickness
const LABEL_W = 1.45, LABEL_H = LABEL_W * (420 / 1024)

/** A spring: moves s[key] towards target with a little overshoot, like a real object. */
function spring(s, key, target, dt, stiffness = 140, damping = 17) {
  const v = s[`v_${key}`] ?? 0
  const nv = v + ((target - s[key]) * stiffness - v * damping) * dt
  s[`v_${key}`] = nv
  s[key] += nv * dt
}

export default function Building({ metric, value, height, style, reduce, portrait, order, ticker }) {
  const root = useRef(), podium = useRef(), lower = useRef(), upper = useRef(), fins = useRef(), ledge = useRef()
  const crown = useRef(), roof = useRef(), label = useRef()
  const hovered = useStore((s) => s.hovered === metric)
  const selected = useStore((s) => s.selected === metric)
  const anySelected = useStore((s) => s.selected !== null)
  const stacked = useStore((s) => s.stacked)
  const { hover, select } = useStore.getState()
  const missing = value == null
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
    const wall = curtainWall(style)
    // Each tier gets its own copy of the wall textures, so the floors can tile to its height.
    const glass = () => {
      const map = wall.map.clone(), orm = wall.orm.clone()
      return new THREE.MeshStandardMaterial({ map, roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1, envMapIntensity: 1.7 })
    }
    return {
      lower: glass(),
      upper: glass(),
      lobby: new THREE.MeshStandardMaterial({ map: lobbyTexture(style), roughness: 0.75 }),
      frame: new THREE.MeshStandardMaterial({ color: style.frame, roughness: 0.4, metalness: 0.55 }),
      accent: new THREE.MeshStandardMaterial({ color: style.accent, emissive: style.accent, emissiveIntensity: 0.6, roughness: 0.3 }),
      plant: new THREE.MeshStandardMaterial({ color: '#b9b4aa', roughness: 0.9 }),
      lot: new THREE.MeshStandardMaterial({ color: SCENE.lot, roughness: 0.85 }),
    }
  }, [style])
  const labelParts = useMemo(() => {
    const l = labelTexture(metric)
    return { ...l, material: new THREE.MeshBasicMaterial({ map: l.texture, transparent: true, depthWrite: false, toneMapped: false }) }
  }, [metric])
  useEffect(() => {
    labelParts.draw(value)
    document.fonts?.ready.then(() => labelParts.draw(value)) // redraw once the web font has loaded
  }, [labelParts, value])
  useEffect(() => {
    const c = value < 0 ? SCENE.loss : style.accent
    mats.accent.color.set(c)
    mats.accent.emissive.set(c)
  }, [value, mats, style])
  const fading = useMemo(() => [mats.lower, mats.upper, mats.lobby, mats.frame, mats.accent, mats.plant, labelParts.material], [mats, labelParts])

  useFrame(({ clock, camera }, rawDt) => {
    if (!root.current) return
    const dt = Math.min(rawDt, 1 / 30)
    const waiting = performance.now() / 1000 < anim.startAt
    const isStacked = stacked && canStack

    // 1. Height (springy), and where the tower stands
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

    // 2. The tower's parts. A stacked piece is just a slice of glass tower.
    const away = Math.hypot(anim.x - homeX, anim.z - homeZ) > 0.05 || anim.y > 0.02
    const piece = isStacked || (away && canStack)
    const seam = piece ? Math.min(0.035, H * 0.3) : 0 // a thin gap between stacked pieces
    const pH = piece ? 0 : Math.min(0.16, H * 0.6)
    const shaft = Math.max(H - pH - seam, 0)
    const setback = !piece && shaft > 0.9
    const s1 = setback ? shaft * 0.8 : shaft, s2 = setback ? shaft - s1 : 0

    podium.current.visible = pH > 0.001
    podium.current.scale.set(PODIUM_W, Math.max(pH, 0.0001), PODIUM_W)
    lower.current.visible = s1 > 0.001
    lower.current.position.y = pH
    lower.current.scale.set(LOWER_W, Math.max(s1, 0.0001), LOWER_W)
    fins.current.visible = s1 > 0.05
    fins.current.position.y = pH
    fins.current.scale.y = Math.max(s1, 0.0001)
    upper.current.visible = setback
    upper.current.position.y = pH + s1
    upper.current.scale.set(UPPER_W, Math.max(s2, 0.0001), UPPER_W)
    ledge.current.visible = setback
    ledge.current.position.y = pH + s1
    const top = pH + s1 + s2
    const topW = setback ? UPPER_W : LOWER_W
    crown.current.visible = !piece && s1 > 0.08
    crown.current.position.y = top - 0.05
    crown.current.scale.set(topW + 0.012, 0.035, topW + 0.012)
    roof.current.visible = !piece && H > 0.35
    roof.current.position.y = top
    roof.current.scale.setScalar(Math.min(Math.max(H / 1.5, 0.45), 1))

    // floors tile up the walls; the upper tier carries on where the lower one stops
    mats.lower.map.repeat.set(1, s1 / (FLOOR_H * FLOORS_PER_TILE))
    mats.upper.map.repeat.set(UPPER_W / LOWER_W, s2 / (FLOOR_H * FLOORS_PER_TILE))
    mats.upper.map.offset.y = (s1 / (FLOOR_H * FLOORS_PER_TILE)) % 1
    mats.lower.roughnessMap.repeat.copy(mats.lower.map.repeat)
    mats.upper.roughnessMap.repeat.copy(mats.upper.map.repeat)
    mats.upper.roughnessMap.offset.copy(mats.upper.map.offset)

    // 3. The label floats (gently bobbing) above the roof, or beside a stacked piece
    const bob = reduce ? 0 : Math.sin(clock.elapsedTime * 1.3 + order) * 0.025
    // labels grow a little as you zoom out, so they stay readable
    const k = Math.min(Math.max(camera.position.length() / 20, 0.85), 1.7)
    if (piece) {
      const side = 0.98
      label.current.position.set(portrait ? 0 : side, H / 2, portrait ? -side : 0)
      label.current.scale.setScalar(0.62 * k)
    } else {
      label.current.position.set(0, (missing ? 0.15 : top + (H > 0.35 ? 0.3 : 0.08)) + (LABEL_H * k) / 2 + 0.06 + bob, 0)
      label.current.scale.setScalar(k)
    }

    // 4. Fade the others when one tower is selected
    const opacity = anySelected && !selected ? 0.18 : 1
    for (const mat of fading) {
      if (reduce) mat.opacity = opacity
      else easing.damp(mat, 'opacity', opacity, 0.2, dt)
      const see = mat.opacity < 0.99 || mat === labelParts.material
      if (mat.transparent !== see) { mat.transparent = see; mat.needsUpdate = true }
    }
  })

  const onOver = (e) => { e.stopPropagation(); hover(metric); document.body.style.cursor = 'pointer' }
  const onOut = () => { hover(null); document.body.style.cursor = '' }
  const onClick = (e) => { e.stopPropagation(); select(selected ? null : metric) }
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]]

  return (
    <group>
      {/* the stone plaza stays put, even when the tower flies off to a stack */}
      <mesh geometry={box} material={mats.lot} position={[homeX, 0, homeZ]} scale={[LOT, 0.05, LOT]} receiveShadow />
      {missing && (
        <lineSegments geometry={outline} position={[homeX, 0.07, homeZ]}>
          <lineBasicMaterial color="#9a9890" />
        </lineSegments>
      )}
      <group ref={root} onPointerOver={onOver} onPointerOut={onOut} onClick={onClick}>
        <group position-y={0.05}>
          <mesh ref={podium} geometry={box} material={mats.lobby} castShadow receiveShadow />
          <mesh ref={lower} geometry={box} material={mats.lower} castShadow receiveShadow />
          <group ref={fins}>
            {corners.map(([cx, cz]) => (
              <mesh key={`${cx}${cz}`} geometry={box} material={mats.frame} position={[cx * LOWER_W / 2, 0, cz * LOWER_W / 2]} scale={[FIN, 1, FIN]} castShadow />
            ))}
          </group>
          <mesh ref={ledge} geometry={box} material={mats.frame} scale={[LOWER_W + 0.04, 0.03, LOWER_W + 0.04]} castShadow receiveShadow />
          <mesh ref={upper} geometry={box} material={mats.upper} castShadow receiveShadow />
          <mesh ref={crown} geometry={box} material={mats.accent} />
          {/* roof: parapet, plant room and antenna */}
          <group ref={roof}>
            <mesh geometry={box} material={mats.frame} scale={[0.6, 0.03, 0.6]} castShadow receiveShadow />
            <mesh geometry={box} material={mats.plant} position={[0.06, 0.03, -0.04]} scale={[0.3, 0.09, 0.24]} castShadow />
            <mesh geometry={box} material={mats.plant} position={[-0.17, 0.03, 0.12]} scale={[0.1, 0.05, 0.1]} castShadow />
            <mesh geometry={antenna} material={mats.frame} position={[0.12, 0.12, -0.08]} scale={[1, 0.3, 1]} />
          </group>
          {/* floating label: two faces back to back, so it reads from both sides */}
          <group ref={label}>
            <group rotation-y={portrait ? Math.PI / 2 : 0} scale={[LABEL_W, LABEL_H, 1]}>
              <mesh geometry={plane} material={labelParts.material} renderOrder={10} />
              <mesh geometry={plane} material={labelParts.material} rotation-y={Math.PI} renderOrder={10} />
            </group>
          </group>
        </group>
      </group>
    </group>
  )
}
