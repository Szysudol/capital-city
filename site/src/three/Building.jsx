// One tower in the city. Its height is the dollar value of one item. Every
// company gets the same modern skyscraper (stone lobby, glass curtain wall,
// corner fins, a set-back upper tier, a lit crown and a rooftop plant room);
// only the colours change. It springs to new heights and rises in a wave when
// the company changes. A flag on its roof says what it is (see Flag.jsx).

import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { easing } from 'maath'
import * as THREE from 'three'
import { curtainWall, FLOORS_PER_TILE, lobbyTexture } from './textures'
import { ROW_TINTS, SCENE, STREETS } from '../theme'
import { useStore } from '../store'
import { HILL, live, lot, origin } from './layout'
import Flag from './Flag'

// ---------- Shared shapes (built once). All have their base at y = 0. ----------
const box = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0)
const outline = new THREE.EdgesGeometry(new THREE.BoxGeometry(0.9, 0.02, 0.9))

const LOT = 1.32              // the stone plaza under each tower
const PODIUM_W = 1.06, LOWER_W = 0.92, UPPER_W = 0.74
const FLOOR_H = 0.1           // one storey
const FIN = 0.045             // corner fin thickness

/** A spring: moves s[key] towards target with a little overshoot, like a real object. */
function spring(s, key, target, dt, stiffness = 140, damping = 17) {
  const v = s[`v_${key}`] ?? 0
  const nv = v + ((target - s[key]) * stiffness - v * damping) * dt
  s[`v_${key}`] = nv
  s[key] += nv * dt
}

export default function Building({ metric, value, height, style, reduce, order, ticker, facing, flagSize = 1 }) {
  const flag = useRef()
  const root = useRef(), podium = useRef(), lower = useRef(), upper = useRef(), fins = useRef(), ledge = useRef()
  const crown = useRef(), roof = useRef()
  const hovered = useStore((s) => s.hovered === metric)
  const selected = useStore((s) => s.selected === metric)
  const anySelected = useStore((s) => s.selected !== null)
  const { hover, select } = useStore.getState()
  const missing = value == null
  const [homeX, homeZ] = lot(metric)
  const target = missing ? 0 : Math.max(height, 0.06)

  // Animation state lives here (not in React state) so it can change every frame cheaply.
  const anim = useMemo(() => ({ h: 0, lift: 0, startAt: 0 }), [])

  // Rise in a wave whenever the company changes (and on first load).
  // rise in a wave when the company changes (after landing, if flying to another district)
  useEffect(() => {
    const landing = useStore.getState().traveling ? 1.9 : 0
    anim.startAt = performance.now() / 1000 + (reduce ? 0 : landing + 0.25 + order * 0.07)
  }, [ticker, anim, order, reduce])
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
      // the foundation is in the row's colour: blue for revenue, green for cash
      lot: new THREE.MeshStandardMaterial({ color: ROW_TINTS[STREETS.findIndex((r) => r.metrics.includes(metric))] ?? SCENE.lot, roughness: 0.6 }),
    }
  }, [style, metric])
  useEffect(() => {
    const c = value < 0 ? SCENE.loss : style.accent
    mats.accent.color.set(c)
    mats.accent.emissive.set(c)
  }, [value, mats, style])
  const fading = useMemo(() => [mats.lower, mats.upper, mats.lobby, mats.frame, mats.accent, mats.plant], [mats])

  useFrame((_, rawDt) => {
    if (!root.current) return
    const dt = Math.min(rawDt, 1 / 30)
    const waiting = performance.now() / 1000 < anim.startAt

    // 1. Height (springy), and a little lift when hovered or tapped
    const goal = waiting ? 0 : target
    if (reduce) anim.h = goal
    else spring(anim, 'h', goal, dt)
    const H = Math.max(anim.h, 0)

    const lift = selected ? 0.3 : hovered ? 0.12 : 0
    if (reduce) anim.lift = lift
    else easing.damp(anim, 'lift', lift, 0.15, dt)
    root.current.position.set(homeX, anim.lift, homeZ)
    live[metric] = { h: H, x: homeX + origin.x, y: HILL + anim.lift, z: homeZ + origin.z }

    // 2. The tower's parts: lobby, lower tier, set-back upper tier, crown, roof
    const pH = Math.min(0.16, H * 0.6)
    const shaft = Math.max(H - pH, 0)
    const setback = shaft > 0.9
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
    crown.current.visible = s1 > 0.08
    crown.current.position.y = top - 0.05
    crown.current.scale.set(topW + 0.012, 0.035, topW + 0.012)
    roof.current.visible = H > 0.35
    roof.current.position.y = top
    roof.current.scale.setScalar(Math.min(Math.max(H / 1.5, 0.45), 1))

    // floors tile up the walls; the upper tier carries on where the lower one stops
    mats.lower.map.repeat.set(1, s1 / (FLOOR_H * FLOORS_PER_TILE))
    mats.upper.map.repeat.set(UPPER_W / LOWER_W, s2 / (FLOOR_H * FLOORS_PER_TILE))
    mats.upper.map.offset.y = (s1 / (FLOOR_H * FLOORS_PER_TILE)) % 1
    mats.lower.roughnessMap.repeat.copy(mats.lower.map.repeat)
    mats.upper.roughnessMap.repeat.copy(mats.upper.map.repeat)
    mats.upper.roughnessMap.offset.copy(mats.upper.map.offset)

    // 3. The flag stands on the roof (or on the ground, if there is no tower)
    if (flag.current) { flag.current.position.y = missing ? 0 : top + (H > 0.35 ? 0.03 : 0); flag.current.scale.setScalar((missing ? 0.65 : 1) * flagSize) }
    live[metric].top = HILL + 0.05 + anim.lift + top

    // 4. Fade the others when one tower is selected
    const opacity = anySelected && !selected ? 0.18 : 1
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
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]]

  return (
    <group>
      {/* the stone plaza the tower stands on */}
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
          {/* roof: parapet and plant room (the flag pole stands in the middle) */}
          <group ref={roof}>
            <mesh geometry={box} material={mats.frame} scale={[0.66, 0.03, 0.66]} castShadow receiveShadow />
            <mesh geometry={box} material={mats.plant} position={[0.12, 0.03, 0.08]} scale={[0.3, 0.09, 0.24]} castShadow />
            <mesh geometry={box} material={mats.plant} position={[0.2, 0.03, -0.18]} scale={[0.1, 0.05, 0.1]} castShadow />
          </group>
          <Flag ref={flag} metric={metric} value={value} facing={facing} />
        </group>
      </group>
    </group>
  )
}
