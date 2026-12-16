// The 3D "Money City". This file is loaded separately (lazily) so the rest of
// the page appears instantly while the 3D library downloads.
//
// A warm, late-afternoon city: a real sky with a low sun, glass that reflects
// that sky, soft contact shading where things meet, and haze in the distance.
// The camera glides in on arrival and flies to whatever you tap.

import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, OrbitControls, PerformanceMonitor } from '@react-three/drei'
import { easing } from 'maath'
import * as THREE from 'three'
import Building from './Building'
import { POLE } from './Flag'
import SkyDome from './SkyDome'
import Surroundings from './Surroundings'

const Effects = lazy(() => import('./Effects'))
import { facingFor, HILL, HOME_DIR, live, MAX_HEIGHT, origin } from './layout'
import { districtOf, SCENE, STREETS } from '../theme'
import { isPhone, qualityTier } from '../lib/device'
import { shown, useCompanyYear, useStore } from '../store'

// Where the sun is: low in the west-ish sky, about 28 degrees up.
const SUN = new THREE.Vector3(8, 4.6, 4.4).normalize()
// How much the haze is pushed back (0 to 1); raised during flights between districts.
const haze = { lift: 0 }

export default function Scene() {
  const [tier] = useState(qualityTier)
  const low = tier !== 'high'
  // Sharpness: phones draw at up to 2x, so the small writing on the flags stays crisp on their tiny,
  // dense screens; computers at up to 1.5x (plenty on a big screen, and far lighter on a laptop's
  // graphics); 1x with no graphics chip at all.
  const [dpr, setDpr] = useState(() => tier === 'minimal' ? 1 : Math.min(window.devicePixelRatio || 1, isPhone() ? 2 : 1.5))
  const [effects, setEffects] = useState(tier === 'high') // extra shading and glow, on stronger devices only
  const [shadows, setShadows] = useState(tier !== 'minimal')
  const [autoRotate, setAutoRotate] = useState(true)
  const selected = useStore((s) => s.selected)
  const traveling = useStore((s) => s.traveling)

  return (
    <>
    <Canvas
      dpr={dpr}
      shadows={shadows ? 'percentage' : false}
      gl={{ antialias: !effects, toneMappingExposure: 0.95 }}
      camera={{ position: [5, 9, 16], fov: 36, near: 0.5, far: 1200 }}
      onPointerMissed={() => useStore.getState().select(null)}
    >
      {/* If the frame rate drops, back off one step at a time until it runs smoothly: the extra effects,
          then the sharpness down to 1x, then the shadows, then a last drop in sharpness */}
      <PerformanceMonitor onDecline={() => {
        if (effects) setEffects(false)
        else if (dpr > 1) setDpr(Math.max(1, dpr - 0.25))
        else if (shadows) setShadows(false)
        else if (dpr > 0.75) setDpr(0.75)
      }} />

      <SkyDome sun={SUN} />
      {/* Haze around the district you are in: the rest of the island fades away (see FocusFog) */}
      <fog attach="fog" args={[SCENE.fog, 30, 55]} />
      <FocusFog />
      {/* Reflections and soft light come from the same sky, so the glass mirrors it */}
      <Environment resolution={128} frames={1} environmentIntensity={0.85}>
        <SkyDome sun={SUN} />
      </Environment>
      <hemisphereLight args={[SCENE.sky, SCENE.bounce, 0.45]} />
      <SunLight
        color={SCENE.sun}
        intensity={3.8}
        castShadow
        shadow-mapSize={low ? [1024, 1024] : [2048, 2048]}
        shadow-bias={-0.0003}
        shadow-normalBias={0.025}
        shadow-radius={4}
        shadow-camera-left={-11}
        shadow-camera-right={11}
        shadow-camera-top={11}
        shadow-camera-bottom={-11}
        shadow-camera-near={1}
        shadow-camera-far={60}
      />

      <City low={low} />
      <CameraRig />
      <OrbitControls
        makeDefault
        enablePan={false}
        enableDamping
        dampingFactor={0.07}
        rotateSpeed={0.6}
        minPolarAngle={0.3}
        maxPolarAngle={1.38}
        minDistance={3}
        maxDistance={40}
        autoRotate={autoRotate && !selected && !traveling} // hold still while a building is open or while flying
        autoRotateSpeed={0.175}
        onStart={() => setAutoRotate(false)} // stop spinning once the visitor takes over
      />

      {effects && <Suspense fallback={null}><Effects /></Suspense>}
    </Canvas>
    </>
  )
}

function City({ low }) {
  const { company, year, max, meta, per100 } = useCompanyYear()
  const ticker = useStore((s) => s.ticker)
  const traveling = useStore((s) => s.traveling)
  const scale = max ? MAX_HEIGHT / max : 0
  // On tall screens (phones), turn the city so the streets run away from the
  // viewer: it then fills the screen's height instead of being squeezed sideways.
  const portrait = useThree((s) => s.size.width < s.size.height)
  // the district this company belongs to: its towers stand at that district's centre
  const district = meta ? districtOf(meta.category) : null
  const { drawn, towersAt } = useDistricts(district, traveling)
  if (!meta || !towersAt) return null
  origin.x = towersAt.center[0]
  origin.z = towersAt.center[1]

  // the flags face the way the camera starts out (the city is turned on tall screens)
  const facing = facingFor(portrait)

  let order = 0
  return (
    <group rotation-y={portrait ? -Math.PI / 2 : 0}>
      <Surroundings low={low} districts={drawn} />
      <group position={[origin.x, HILL, origin.z]}>{/* the towers stand on the hill */}
      {STREETS.flatMap((street) => street.metrics).map((metric) => {
        const v = shown(year, metric, per100)
        return (
          <Building
            key={metric}
            metric={metric}
            value={v}
            height={v == null ? 0 : Math.min(Math.abs(v) * scale, MAX_HEIGHT * 1.2)}
            style={meta.style}
            ready={!!company && !!year}
           
            order={order++}
            ticker={ticker}
            facing={facing}
            flagSize={portrait ? 1.45 : 1.15} // larger on phones, so the names can be read
          />
        )
      })}
      </group>
    </group>
  )
}

/**
 * Which districts to draw, and where the towers stand. Flying to another
 * district, the one you leave stays drawn until you land (by then it is lost
 * in the haze), and the towers sink where they are before moving over, so
 * nothing vanishes or jumps in front of you.
 */
function useDistricts(district, traveling) {
  const [drawn, setDrawn] = useState(district ? [district] : [])
  const [towersAt, setTowersAt] = useState(district)
  const id = district?.id
  useEffect(() => {
    if (!district) return
    setDrawn((list) => (list[0]?.id === district.id ? list : [district, ...list.filter((d) => d.id !== district.id)]))
    const t = setTimeout(() => setTowersAt(district), 450) // the towers are down by then
    return () => clearTimeout(t)
  }, [id])
  useEffect(() => {
    if (!traveling && district) setDrawn((list) => (list.length > 1 ? [list[0]] : list))
  }, [traveling, id])
  return { drawn, towersAt: towersAt ?? district }
}

/** How much of the screen the floating controls cover, so the city can sit in the free space. */
function measureFreeSpace(panelOpen, sheetOpen) {
  const H = innerHeight, W = innerWidth
  const top = document.querySelector('.topbar')?.getBoundingClientRect().bottom ?? 0
  const dock = document.querySelector('.dock')?.getBoundingClientRect().top ?? H
  const panel = document.querySelector('.panel')
  const desktop = W > 900
  const right = W > 1100 && panelOpen && panel ? panel.offsetWidth + 24 : 0
  // Phones: when the details sheet is pulled up, only the strip above it is free.
  if (!desktop && sheetOpen && panel) return { left: 0, right: W, top: Math.min(top, H * 0.3), bottom: Math.max(H - panel.offsetHeight, top + 120) }
  // the city sits below the buttons (on phones, unless they reach past 36% of the height), so the tallest tower's label stays clear
  return { left: 0, right: W - right, top: desktop ? Math.min(top, H * 0.5) : Math.min(top, H * 0.36), bottom: Math.max(dock, H * 0.6) }
}

/** The camera director.
 *  - Frames the city so it fits in the free space between the controls.
 *  - Glides in from high up when the page opens.
 *  - Swoops over to a building when you tap it, and back out when you let go.
 *  - Slides the picture aside when the numbers panel opens.
 *  - Flies across the island to another district: up, over and down. */
function CameraRig() {
  const { camera, size } = useThree()
  const controls = useThree((s) => s.controls)
  const selected = useStore((s) => s.selected)
  const panelOpen = useStore((s) => s.panelOpen)
  const sheetOpen = useStore((s) => s.sheetOpen)
  const flight = useRef(null)
  const home = useRef(null)
  const offset = useRef({ x: 0, y: 0, goalX: 0, goalY: 0 })
  const freeMid = useRef(null) // the middle of the free space, top to bottom, in pixels
  const first = useRef(true)
  const introDone = useRef(false)
  const travel = useRef(null)
  const lastDistrict = useRef(null)
  const [layout, setLayout] = useState(0)
  const category = useStore((s) => s.index?.companies.find((c) => c.ticker === s.ticker)?.category)
  const district = category ? districtOf(category) : null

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
    // Fit the towers snugly: half their width across, and half their height up and down.
    const across = portrait ? 3.6 : 6.0, up = portrait ? 7.6 : 5.5 // up includes room for the label on the tallest tower
    const dist = Math.max(across / Math.sin(horizontal / 2), up / Math.sin(vertical / 2))
    const dir = new THREE.Vector3(...(portrait ? HOME_DIR.portrait : HOME_DIR.wide)).normalize()
    const [cx, cz] = district?.center ?? [0, 0]
    const target = portrait ? new THREE.Vector3(-cz, 3.9 + HILL, cx) : new THREE.Vector3(cx, 3.6 + HILL, cz) // the city is turned on tall screens
    home.current = { target, dist, dir }
    const moved = district && lastDistrict.current && lastDistrict.current !== district.id
    if (district) lastDistrict.current = district.id
    offset.current.goalX = size.width / 2 - (free.left + fw / 2)
    offset.current.goalY = size.height / 2 - (free.top + fh / 2)
    freeMid.current = free.top + fh / 2

    if (first.current) {
      first.current = false
      // Start high and far, then glide down into place.
      controls.target.copy(target)
      camera.position.copy(target).addScaledVector(new THREE.Vector3(-0.3, 1.4, 0.6).normalize(), dist * 1.9)
      offset.current.x = offset.current.goalX
      offset.current.y = offset.current.goalY
      flight.current = { ...home.current } // includes dir: swing round to the home angle
    } else if (moved) {
      // Another district: fly there.
      const fromOff = camera.position.clone().sub(controls.target)
      travel.current = {
        t: 0, dur: 2.6, fromT: controls.target.clone(), toT: target.clone(),
        fromDir: fromOff.clone().normalize(), toDir: dir.clone(), fromDist: fromOff.length(), toDist: dist,
        span: controls.target.distanceTo(target),
      }
      flight.current = null
      controls.enabled = false
    } else if (travel.current) {
      // The screen changed mid-flight: just land in the right place.
      travel.current.toT.copy(target)
      travel.current.toDir.copy(dir)
      travel.current.toDist = dist
    } else if (!useStore.getState().selected) {
      if (useStore.getState().traveling) useStore.getState().setTraveling(false) // nothing to fly to
      // Refit (keeping the visitor's angle once the opening glide is over).
      flight.current = { ...home.current, dir: introDone.current ? null : dir }
    }
  }, [camera, controls, size.width, size.height, panelOpen, sheetOpen, layout, district])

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
    // Up and down, follow the towers themselves: however the visitor turns or tilts the city, the picture
    // slides so all the towers and their flags sit in the middle of the free space, clear of the buttons
    // at the top and the bar at the bottom (not while flying, or while looking at one building).
    let goalY = o.goalY
    const span = !travel.current && !useStore.getState().selected && freeMid.current != null && towersOnScreen(camera, size)
    if (span) goalY = THREE.MathUtils.clamp((span[0] + span[1]) / 2 - freeMid.current, o.goalY - size.height * 0.3, o.goalY + size.height * 0.3)
    easing.damp(o, 'x', o.goalX, 0.35, dt); easing.damp(o, 'y', goalY, 0.35, dt)
    if (!camera.view || Math.abs(camera.view.offsetX - o.x) > 0.1 || Math.abs(camera.view.offsetY - o.y) > 0.1) {
      camera.setViewOffset(size.width, size.height, o.x, o.y, size.width, size.height)
    }

    // The flight between districts: rise, cross the island, come down.
    const tr = travel.current
    if (tr && controls) {
      tr.t += dt
      const u = Math.min(tr.t / tr.dur, 1)
      const e = u * u * u * (u * (u * 6 - 15) + 10) // gentle start and finish
      const lift = Math.sin(Math.PI * e) // rise and settle as gently as it moves
      controls.target.lerpVectors(tr.fromT, tr.toT, e)
      off.copy(tr.fromDir).lerp(tr.toDir, e).normalize()
      off.y += lift * 1.8 // look down at the island on the way
      off.normalize()
      const dist = THREE.MathUtils.lerp(tr.fromDist, tr.toDist, e) + lift * tr.span * 0.28
      camera.position.copy(controls.target).addScaledVector(off, dist)
      camera.lookAt(controls.target) // (the orbit controls, which usually aim the camera, are paused during the flight)
      haze.lift = lift
      if (u >= 1) {
        travel.current = null
        introDone.current = true
        controls.enabled = true
        useStore.getState().setTraveling(false)
      }
      return
    }

    const f = flight.current
    if (!f || !controls) return
    const t = controls.target
    before.copy(t)
    easing.damp3(t, f.target, 0.45, dt)
    camera.position.add(before.sub(t).negate()) // move the camera along with its target
    off.copy(camera.position).sub(t)
    const d = off.length()
    off.normalize()
    if (f.dir) off.lerp(f.dir, 1 - Math.exp(-2.2 * dt)).normalize()
    const nd = THREE.MathUtils.damp(d, f.dist, 2.6, dt)
    camera.position.copy(t).addScaledVector(off, nd)
    const done = t.distanceTo(f.target) < 0.01 && Math.abs(nd - f.dist) < 0.02 && (!f.dir || off.distanceTo(f.dir) < 0.002)
    if (done) { flight.current = null; if (f.dir) introDone.current = true }
  })
  return null
}

/** How high and low the current district's towers (with their flags) reach on screen, in pixels from the top
 *  of the whole picture (before it is slid into the free space), or null if there is nothing to measure. */
const point = new THREE.Vector3()
function towersOnScreen(camera, size) {
  const portrait = size.width < size.height
  const flag = POLE * (portrait ? 1.45 : 1.15) // the flag pole above the roof (see flagSize)
  const k = 1 / Math.tan((camera.fov * Math.PI) / 360)
  let lo = Infinity, hi = -Infinity
  for (const b of Object.values(live)) {
    for (const y of [b.y, (b.top ?? b.y + b.h) + flag]) {
      if (portrait) point.set(-b.z, y, b.x) // the city is turned on tall screens
      else point.set(b.x, y, b.z)
      point.applyMatrix4(camera.matrixWorldInverse)
      if (point.z > -0.5) continue // behind the camera
      const py = ((1 - (point.y / -point.z) * k) / 2) * size.height
      lo = Math.min(lo, py); hi = Math.max(hi, py)
    }
  }
  return lo < hi ? [lo, hi] : null
}

/** The sun: follows the point the camera looks at (gliding along with it on a flight), so its shadows are always sharp where you look. */
function SunLight(props) {
  const light = useRef()
  const target = useMemo(() => new THREE.Object3D(), [])
  useFrame(({ controls }) => {
    if (!light.current || !controls) return
    if (light.current.target !== target) light.current.target = target
    // step in whole shadow-map pixels (22 units / 2048), so shadow edges don't shimmer as it moves
    const px = 22 / 2048
    target.position.set(Math.round(controls.target.x / px) * px, 0, Math.round(controls.target.z / px) * px)
    light.current.position.copy(target.position).addScaledVector(SUN, 24)
  })
  return (
    <>
      <primitive object={target} />
      <directionalLight ref={light} {...props} />
    </>
  )
}

/**
 * Keeps the district you are looking at clear and hides everything beyond it
 * in a soft haze: the haze starts just past the point the camera looks at and
 * is complete about 30 steps further on, so the district's own landmarks
 * stay in view. Up high during a flight it lifts a
 * little, so you glimpse the island passing below.
 */
function FocusFog() {
  useFrame(({ scene, camera, controls }) => {
    if (!scene.fog || !controls) return
    const d = camera.position.distanceTo(controls.target)
    scene.fog.near = d + 7 + haze.lift * 25
    scene.fog.far = d + 36 + haze.lift * 60
  })
  return null
}
