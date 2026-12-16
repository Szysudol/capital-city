// One tower in the city. Its height is the dollar value of one item. Every
// company gets the same modern skyscraper (stone lobby, glass curtain wall,
// corner fins, a set-back upper tier, a lit crown and a rooftop plant room);
// only the colours change. It springs to new heights as time moves. When the
// company changes, the towers first sink in their old colours, change while
// they are down (once the new company's numbers have arrived), then rise again
// in a wave. A flag on its roof says what it is (see Flag.jsx).

import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { easing } from 'maath'
import * as THREE from 'three'
import { curtainWall, FLOORS_PER_TILE, lobbyTexture } from './textures'
import { SCENE } from '../theme'
import { useStore } from '../store'
import { HILL, live, lot, motion, origin } from './layout'
import Flag from './Flag'
import { night } from './night'

// ---------- Shared shapes (built once). All have their base at y = 0. ----------
const box = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0)
const outline = new THREE.EdgesGeometry(new THREE.BoxGeometry(0.9, 0.02, 0.9))

// The puff of dust when a tower lands at a new height: a soft ring, drawn once and shared.
const puffGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
const puffTex = (() => {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')
  const grad = g.createRadialGradient(64, 64, 10, 64, 64, 64)
  grad.addColorStop(0, 'rgba(255,255,255,0)')
  grad.addColorStop(0.55, 'rgba(255,255,255,0.95)')
  grad.addColorStop(0.75, 'rgba(255,255,255,0.6)')
  grad.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = grad
  g.fillRect(0, 0, 128, 128)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
})()
const PUFF_TIME = 0.9 // seconds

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

// The duel: where each pair's second tower has got to (its roof height), so the shared flag can stand on the taller one.
export const pairTops = {}

/** slim and dx: in a duel each lot holds two slimmer towers side by side (this one's width share, and how far it
 *  stands off the lot's middle). second: the rival's tower, which has no flag of its own. pair: the two amounts
 *  for the shared flag. */
export default function Building({ metric, value: newValue, height, style: newStyle, ready, order, ticker, facing, flagSize = 1, slim = 1, dx = 0, second = false, pair = null }) {
  const flag = useRef()
  const root = useRef(), podium = useRef(), lower = useRef(), upper = useRef(), fins = useRef(), ledge = useRef()
  const crown = useRef(), roof = useRef()
  const hovered = useStore((s) => s.hovered === metric)
  const selected = useStore((s) => s.selected === metric)
  const anySelected = useStore((s) => s.selected !== null)
  const { hover, select } = useStore.getState()
  const [homeX, homeZ] = lot(metric)

  // Which company the tower is dressed as. After a switch it keeps the old one
  // until it has sunk out of sight and the new company's numbers are here.
  const [worn, setWorn] = useState({ ticker: null, style: newStyle, value: null })
  const current = worn.ticker === ticker
  const style = current ? newStyle : worn.style
  const value = current ? newValue : worn.value
  const missing = value == null
  const target = missing ? 0 : Math.max(height, 0.06)
  const next = useRef()
  next.current = { ticker, style: newStyle, value: newValue, ready }

  // Animation state lives here (not in React state) so it can change every frame cheaply.
  const anim = useMemo(() => ({ h: 0, lift: 0, flag: 0, startAt: Infinity, switchedAt: 0, landing: 0, s: slim, dx, puff: Infinity, rising: null }), []) // eslint-disable-line react-hooks/exhaustive-deps

  // When the company changes, note when (and whether the camera is flying to another district first).
  useEffect(() => {
    anim.switchedAt = performance.now() / 1000
    anim.landing = useStore.getState().traveling ? 1.9 : 0.25
  }, [ticker, anim])
  // A little bounce when tapped.
  useEffect(() => { if (selected) anim.v_h = (anim.v_h ?? 0) + 2.5 }, [selected, anim])

  const puff = useRef()
  const puffMat = useMemo(() => new THREE.MeshBasicMaterial({ map: puffTex, color: '#c9b894', transparent: true, opacity: 0, depthWrite: false, toneMapped: false }), [])
  useEffect(() => () => puffMat.dispose(), [puffMat])
  const mats = useMemo(() => {
    const wall = curtainWall(style)
    // Each tier gets its own copy of the wall textures, so the floors can tile to its height.
    const glass = () => {
      const map = wall.map.clone(), orm = wall.orm.clone(), lit = wall.lit.clone()
      // the lit windows are always there, just switched off by day (so nothing is rebuilt at dusk)
      return new THREE.MeshStandardMaterial({ map, roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1, envMapIntensity: 1.7,
        emissiveMap: lit, emissive: '#ffffff', emissiveIntensity: 0 })
    }
    return {
      lower: glass(),
      upper: glass(),
      lobby: new THREE.MeshStandardMaterial({ map: lobbyTexture(style), roughness: 0.75, emissiveMap: lobbyTexture(style), emissive: '#ffd9a8', emissiveIntensity: 0 }),
      frame: new THREE.MeshStandardMaterial({ color: style.frame, roughness: 0.4, metalness: 0.55 }),
      accent: new THREE.MeshStandardMaterial({ color: style.accent, emissive: style.accent, emissiveIntensity: 0.6, roughness: 0.3 }),
      plant: new THREE.MeshStandardMaterial({ color: '#b9b4aa', roughness: 0.9 }),
    }
  }, [style])
  useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats])
  useEffect(() => () => { if (second) { delete pairTops[metric]; delete live[`${metric}~b`] } }, [second, metric])
  useEffect(() => {
    const c = value < 0 ? SCENE.loss : style.accent
    mats.accent.color.set(c)
    mats.accent.emissive.set(c)
  }, [value, mats, style])
  const fading = useMemo(() => [mats.lower, mats.upper, mats.lobby, mats.frame, mats.accent, mats.plant], [mats])

  useFrame((_, rawDt) => {
    if (!root.current) return
    const dt = Math.min(rawDt, 1 / 30)
    const now = performance.now() / 1000

    // 0. Changing company: once sunk (and the numbers are here), put on the new
    //    company and rise in a wave, after the camera lands if it is flying
    const n = next.current
    if (!current && n.ready && anim.h <= 0.02 && anim.putOn !== n.ticker) {
      anim.putOn = n.ticker // (React shows the change on its next render; don't repeat it meanwhile)
      setWorn({ ticker: n.ticker, style: n.style, value: n.value })
      anim.startAt = Math.max(now + 0.05, anim.switchedAt + anim.landing) + order * 0.07
    }
    const waiting = (!current && anim.putOn !== n.ticker) || now < anim.startAt

    // 1. Height (springy), and a little lift when hovered or tapped
    const goal = waiting ? 0 : target
    // a clear rise to a new height: remember it, so the landing can puff
    if (goal > anim.h + 0.12 && anim.rising !== goal) anim.rising = goal
    spring(anim, 'h', goal, dt)
    if (anim.rising != null && anim.h >= anim.rising - 0.005) { anim.rising = null; anim.puff = now } // touched down at the top of its rise
    if (anim.rising != null && anim.rising !== goal && goal <= anim.h) anim.rising = null // it was sent back down before landing
    const H = Math.max(anim.h, 0)
    // still moving? then the shadows need redrawing every frame (see ShadowPacer in Scene.jsx)
    if (Math.abs(anim.v_h ?? 0) > 0.003 || Math.abs(anim.h - goal) > 0.003 || Math.abs(anim.s - slim) > 0.002 || Math.abs(anim.dx - dx) > 0.002) motion.last = now * 1000

    const lift = selected ? 0.3 : hovered ? 0.12 : 0
    easing.damp(anim, 'lift', lift, 0.15, dt)
    if (Math.abs(anim.lift - lift) > 0.002) motion.last = now * 1000
    // slimming down (or back) when a duel starts or ends
    easing.damp(anim, 's', slim, 0.25, dt)
    easing.damp(anim, 'dx', dx, 0.25, dt)
    const w = anim.s
    root.current.position.set(homeX + anim.dx, anim.lift, homeZ)
    live[second ? `${metric}~b` : metric] = { h: H, x: homeX + anim.dx + origin.x, y: HILL + anim.lift, z: homeZ + origin.z }

    // 2. The tower's parts: lobby, lower tier, set-back upper tier, crown, roof
    const pH = Math.min(0.16, H * 0.6)
    const shaft = Math.max(H - pH, 0)
    const setback = shaft > 0.9
    const s1 = setback ? shaft * 0.8 : shaft, s2 = setback ? shaft - s1 : 0

    podium.current.visible = pH > 0.001
    podium.current.scale.set(PODIUM_W * w, Math.max(pH, 0.0001), PODIUM_W * w)
    lower.current.visible = s1 > 0.001
    lower.current.position.y = pH
    lower.current.scale.set(LOWER_W * w, Math.max(s1, 0.0001), LOWER_W * w)
    fins.current.visible = s1 > 0.05
    fins.current.position.y = pH
    fins.current.scale.set(w, Math.max(s1, 0.0001), w)
    upper.current.visible = setback
    upper.current.position.y = pH + s1
    upper.current.scale.set(UPPER_W * w, Math.max(s2, 0.0001), UPPER_W * w)
    ledge.current.visible = setback
    ledge.current.position.y = pH + s1
    ledge.current.scale.set((LOWER_W + 0.04) * w, 0.03, (LOWER_W + 0.04) * w)
    const top = pH + s1 + s2
    const topW = setback ? UPPER_W : LOWER_W
    crown.current.visible = s1 > 0.08
    crown.current.position.y = top - 0.05
    crown.current.scale.set((topW + 0.012) * w, 0.035, (topW + 0.012) * w)
    roof.current.visible = H > 0.35
    roof.current.position.y = top
    const r = Math.min(Math.max(H / 1.5, 0.45), 1)
    roof.current.scale.set(r * w, r, r * w)

    // floors tile up the walls; the upper tier carries on where the lower one stops
    mats.lower.map.repeat.set(1, s1 / (FLOOR_H * FLOORS_PER_TILE))
    mats.upper.map.repeat.set(UPPER_W / LOWER_W, s2 / (FLOOR_H * FLOORS_PER_TILE))
    mats.upper.map.offset.y = (s1 / (FLOOR_H * FLOORS_PER_TILE)) % 1
    mats.lower.roughnessMap.repeat.copy(mats.lower.map.repeat)
    mats.upper.roughnessMap.repeat.copy(mats.upper.map.repeat)
    mats.upper.roughnessMap.offset.copy(mats.upper.map.offset)
    mats.lower.emissiveMap.repeat.copy(mats.lower.map.repeat)
    mats.upper.emissiveMap.repeat.copy(mats.upper.map.repeat)
    mats.upper.emissiveMap.offset.copy(mats.upper.map.offset)
    // night: office lights on, and the lobby glows
    mats.lower.emissiveIntensity = mats.upper.emissiveIntensity = night.t * 1.25
    mats.lobby.emissiveIntensity = night.t * 0.45
    mats.accent.emissiveIntensity = 0.6 + night.t * 0.9

    // 3. The flag stands on the roof (or on the ground, if there is no tower);
    //    it folds away while the towers change company and unfolds as they rise
    easing.damp(anim, 'flag', waiting ? 0 : 1, waiting ? 0.06 : 0.18, dt)
    const myTop = missing ? 0 : top + (H > 0.35 ? 0.03 : 0)
    if (second) pairTops[metric] = { top: myTop, x: anim.dx }
    if (flag.current) {
      flag.current.visible = anim.flag > 0.01
      // in a duel the shared flag stands on whichever of the two towers is taller
      const other = pair ? pairTops[metric] : null
      const onOther = other && other.top > myTop
      flag.current.position.y = onOther ? other.top : myTop
      flag.current.position.x = onOther ? other.x - anim.dx : 0
      flag.current.scale.setScalar((missing ? 0.65 : 1) * flagSize * anim.flag)
    }
    live[metric].top = HILL + 0.05 + anim.lift + top

    // 3b. The landing: a ring of dust spreads from the foot and fades
    const pt = (now - anim.puff) / PUFF_TIME
    if (puff.current) {
      puff.current.visible = pt >= 0 && pt < 1
      if (puff.current.visible) {
        const k = 1 - (1 - pt) ** 3
        puff.current.scale.setScalar(PODIUM_W * w * (1.0 + k * 1.2))
        puffMat.opacity = 0.95 * (1 - pt) * (anySelected && !selected ? 0.2 : 1)
      }
    }

    // 4. Fade the others when one tower is selected
    const opacity = anySelected && !selected ? 0.18 : 1
    for (const mat of fading) {
      easing.damp(mat, 'opacity', opacity, 0.2, dt)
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
      {/* (the coloured block it stands on belongs to the district: Lots in Surroundings.jsx) */}
      {missing && (
        <lineSegments geometry={outline} position={[homeX + dx, 0.07, homeZ]} scale={[slim, 1, slim]}>
          <lineBasicMaterial color="#9a9890" />
        </lineSegments>
      )}
      <group ref={root} onPointerOver={onOver} onPointerOut={onOut} onClick={onClick}>
        <mesh ref={puff} geometry={puffGeo} material={puffMat} position-y={0.11} visible={false} renderOrder={1} raycast={() => null} />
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
          {!second && <Flag ref={flag} metric={metric} value={value} facing={facing} pair={pair} />}
        </group>
      </group>
    </group>
  )
}
