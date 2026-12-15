// The 3D "Money City". This file is loaded separately (lazily) so the rest of
// the page appears instantly while the 3D library downloads.
//
// The city stands on a block of "rock" (one layer per year), like a diorama.
// Coins flow between the buildings, cloud shadows drift over, and the camera
// glides in on arrival and swoops over to whatever you tap.

import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls, PerformanceMonitor } from '@react-three/drei'
import { easing } from 'maath'
import * as THREE from 'three'
import Building from './Building'
import MoneyFlow from './MoneyFlow'
import Plinth from './Plinth'
import { streetTexture } from './textures'
import { live, MAX_HEIGHT, SPACING, STREET_GAP } from './layout'
import { SCENE, STREETS } from '../theme'
import { qualityTier, useReducedMotion } from '../lib/device'
import { useCompanyYear, useStore, value } from '../store'

export default function Scene() {
  const [tier] = useState(qualityTier)
  const [dpr, setDpr] = useState(tier === 'low' ? 1.25 : 1.75)
  const reduce = useReducedMotion()
  const [autoRotate, setAutoRotate] = useState(true)
  const selected = useStore((s) => s.selected)

  return (
    <Canvas
      dpr={dpr}
      shadows="percentage"
      gl={{ alpha: true, antialias: true }}
      camera={{ position: [5, 9, 16], fov: 36 }}
      onPointerMissed={() => useStore.getState().select(null)}
    >
      {/* If the frame rate drops, render at a lower resolution */}
      <PerformanceMonitor onDecline={() => setDpr(1)} />

      {/* Daylight: blue sky above, warm bounce light from below, and an afternoon sun */}
      <hemisphereLight args={[SCENE.sky, SCENE.bounce, 1.15]} />
      <Sun reduce={reduce}
        color={SCENE.sun}
        intensity={2.6}
        castShadow
        shadow-mapSize={tier === 'low' ? [1024, 1024] : [2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
        shadow-camera-left={-10}
        shadow-camera-right={10}
        shadow-camera-top={10}
        shadow-camera-bottom={-10}
        shadow-camera-far={40}
      />

      <City reduce={reduce} low={tier === 'low'} />
      <CameraRig reduce={reduce} />
      <OrbitControls
        makeDefault
        enablePan={false}
        enableDamping
        dampingFactor={0.07}
        rotateSpeed={0.6}
        minPolarAngle={0.3}
        maxPolarAngle={1.38}
        minDistance={5}
        maxDistance={60}
        autoRotate={autoRotate && !reduce && !selected} // hold still while a building is open
        autoRotateSpeed={0.175}
        onStart={() => setAutoRotate(false)} // stop spinning once the visitor takes over
      />
    </Canvas>
  )
}

function City({ reduce, low }) {
  const { company, year, max, meta } = useCompanyYear()
  const ticker = useStore((s) => s.ticker)
  const period = useStore((s) => s.period)
  const scale = max ? MAX_HEIGHT / max : 0
  // On tall screens (phones), turn the city so the streets run away from the
  // viewer: it then fills the screen's height instead of being squeezed sideways.
  const portrait = useThree((s) => s.size.width < s.size.height)
  if (!meta) return null

  let order = 0
  return (
    <group rotation-y={portrait ? -Math.PI / 2 : 0}>
      <Plinth company={company} period={period} style={meta.style} reduce={reduce} />

      {STREETS.map((street, row) => {
        const z = (row - 0.5) * STREET_GAP
        const width = street.metrics.length * SPACING
        return (
          <group key={street.id} position={[0, 0, z]}>
            {/* the street block and its name painted on the pavement */}
            <mesh rotation-x={-Math.PI / 2} position-y={0.005} receiveShadow>
              <planeGeometry args={[width + 0.8, 1.9]} />
              <meshStandardMaterial color={SCENE.street} roughness={1} />
            </mesh>
            <StreetName text={street.title} position={[-width / 2 - 0.3, 0.012, 1.35]} />
          </group>
        )
      })}

      {STREETS.flatMap((street) => street.metrics).map((metric) => {
        const v = value(year, metric)
        return (
          <Building
            key={metric}
            metric={metric}
            value={v}
            height={v == null ? 0 : Math.abs(v) * scale}
            style={meta.style}
            reduce={reduce}
            portrait={portrait}
            order={order++}
            ticker={ticker}
          />
        )
      })}

      {!reduce && <MoneyFlow year={year} color={meta.style.accent} low={low} />}
    </group>
  )
}

function StreetName({ text, position }) {
  const tex = useMemo(() => streetTexture(text), [text])
  return (
    <mesh rotation-x={-Math.PI / 2} position={position}>
      <planeGeometry args={[4.4, 0.41]} />
      <meshBasicMaterial map={tex} transparent depthWrite={false} toneMapped={false} side={THREE.DoubleSide} />
    </mesh>
  )
}

/** The afternoon sun drifts very slowly, so the shadows creep across the city. */
function Sun({ reduce, ...props }) {
  const ref = useRef()
  useFrame(({ clock }) => {
    if (!ref.current) return
    const a = reduce ? 0.7 : 0.7 + Math.sin(clock.elapsedTime * 0.05) * 0.28
    ref.current.position.set(Math.cos(a) * 9.2, 12, Math.sin(a) * 9.2)
  })
  return <directionalLight ref={ref} position={[7, 12, 6]} {...props} />
}

/** How much of the screen the floating controls cover, so the city can sit in the free space. */
function measureFreeSpace(panelOpen, sheetOpen) {
  const H = innerHeight, W = innerWidth
  const top = document.querySelector('.topbar')?.getBoundingClientRect().bottom ?? 0
  const dock = document.querySelector('.dock')?.getBoundingClientRect().top ?? H
  const panel = document.querySelector('.panel')
  const desktop = W > 760
  const right = desktop && panelOpen && panel ? panel.offsetWidth + 24 : 0
  // Phones: when the details sheet is pulled up, only the strip above it is free.
  if (!desktop && sheetOpen && panel) return { left: 0, right: W, top: Math.min(top, H * 0.3), bottom: Math.max(H - panel.offsetHeight, top + 120) }
  return { left: 0, right: W - right, top: Math.min(top, H * 0.3), bottom: Math.max(dock, H * 0.6) }
}

/** The camera director.
 *  - Frames the city so it fits in the free space between the controls.
 *  - Glides in from high up when the page opens.
 *  - Swoops over to a building when you tap it, and back out when you let go.
 *  - Slides the picture aside when the numbers panel opens. */
function CameraRig({ reduce }) {
  const { camera, size } = useThree()
  const controls = useThree((s) => s.controls)
  const selected = useStore((s) => s.selected)
  const panelOpen = useStore((s) => s.panelOpen)
  const sheetOpen = useStore((s) => s.sheetOpen)
  const flight = useRef(null)
  const home = useRef(null)
  const offset = useRef({ x: 0, y: 0, goalX: 0, goalY: 0 })
  const first = useRef(true)
  const introDone = useRef(false)
  const [layout, setLayout] = useState(0)

  // Re-fit whenever the controls around the city change size (e.g. once the data loads).
  useEffect(() => {
    const ro = new ResizeObserver(() => setLayout((n) => n + 1))
    document.querySelectorAll('.topbar, .dock').forEach((el) => ro.observe(el))
    return () => ro.disconnect()
  }, [])

  // Work out the "home" view for this screen size.
  useEffect(() => {
    if (!controls) return
    const portrait = size.width < size.height
    const free = measureFreeSpace(panelOpen, sheetOpen)
    const fw = free.right - free.left, fh = free.bottom - free.top
    const vertical = 2 * Math.atan(Math.tan((camera.fov * Math.PI) / 360) * (fh / size.height))
    const horizontal = 2 * Math.atan(Math.tan((camera.fov * Math.PI) / 360) * (fw / size.height))
    const radius = portrait ? 5.3 : 6.9 // rough half-size of the city as seen from the camera
    const dist = radius / Math.sin(Math.min(vertical, horizontal) / 2)
    const dir = new THREE.Vector3(...(portrait ? [-0.8, 6.2, 10] : [5, 5.2, 10])).normalize()
    const target = new THREE.Vector3(0, portrait ? 1.1 : 1.9, 0)
    home.current = { target, dist, dir }
    offset.current.goalX = size.width / 2 - (free.left + fw / 2)
    offset.current.goalY = size.height / 2 - (free.top + fh / 2)

    if (first.current) {
      first.current = false
      // Start high and far, then glide down into place.
      controls.target.copy(target)
      camera.position.copy(target).addScaledVector(new THREE.Vector3(-0.3, 1.4, 0.6).normalize(), dist * 1.9)
      offset.current.x = offset.current.goalX
      offset.current.y = offset.current.goalY
      flight.current = { ...home.current } // includes dir: swing round to the home angle
    } else if (!useStore.getState().selected) {
      // Refit (keeping the visitor's angle once the opening glide is over).
      flight.current = { ...home.current, dir: introDone.current ? null : dir }
    }
  }, [camera, controls, size.width, size.height, panelOpen, sheetOpen, layout])

  // Fly to the tapped building, or back home.
  useEffect(() => {
    if (!home.current) return
    if (!selected) { flight.current = { ...home.current, dir: null }; return }
    const b = live[selected]
    if (!b) return
    const portrait = size.width < size.height
    const p = new THREE.Vector3(b.x, b.y + b.h * 0.55, b.z)
    if (portrait) p.set(-b.z, p.y, b.x) // the city is turned on tall screens
    flight.current = { target: p, dist: home.current.dist * (portrait ? 0.5 : 0.62), dir: null }
  }, [selected, size.width, size.height])

  // Hand control to the visitor as soon as they drag or zoom.
  useEffect(() => {
    if (!controls) return
    const stop = () => { flight.current = null; introDone.current = true }
    controls.addEventListener('start', stop)
    return () => controls.removeEventListener('start', stop)
  }, [controls])

  const before = useMemo(() => new THREE.Vector3(), [])
  const off = useMemo(() => new THREE.Vector3(), [])
  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 1 / 30)
    // Keep the city centred in the free space (smoothly, as the panel slides).
    const o = offset.current
    if (reduce) { o.x = o.goalX; o.y = o.goalY }
    else { easing.damp(o, 'x', o.goalX, 0.35, dt); easing.damp(o, 'y', o.goalY, 0.35, dt) }
    if (!camera.view || Math.abs(camera.view.offsetX - o.x) > 0.1 || Math.abs(camera.view.offsetY - o.y) > 0.1) {
      camera.setViewOffset(size.width, size.height, o.x, o.y, size.width, size.height)
    }

    const f = flight.current
    if (!f || !controls) return
    const t = controls.target
    before.copy(t)
    if (reduce) t.copy(f.target)
    else easing.damp3(t, f.target, 0.45, dt)
    camera.position.add(before.sub(t).negate()) // move the camera along with its target
    off.copy(camera.position).sub(t)
    const d = off.length()
    off.normalize()
    if (f.dir) off.lerp(f.dir, reduce ? 1 : 1 - Math.exp(-2.2 * dt)).normalize()
    const nd = reduce ? f.dist : THREE.MathUtils.damp(d, f.dist, 2.6, dt)
    camera.position.copy(t).addScaledVector(off, nd)
    const done = t.distanceTo(f.target) < 0.01 && Math.abs(nd - f.dist) < 0.02 && (!f.dir || off.distanceTo(f.dir) < 0.002)
    if (done) { flight.current = null; if (f.dir) introDone.current = true }
  })
  return null
}
