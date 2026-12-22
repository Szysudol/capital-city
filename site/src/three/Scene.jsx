// The 3D "Money City". This file is loaded separately (lazily) so the rest of
// the page appears instantly while the 3D library downloads.
//
// A warm, late-afternoon city: a real sky with a low sun, glass that reflects
// that sky, and haze in the distance.
// The camera glides in on arrival and flies to whatever you tap.

import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, OrbitControls, PerformanceMonitor } from '@react-three/drei'
import { easing } from 'maath'
import * as THREE from 'three'
import Building, { NO_TOWER_FLAG } from './Building'
import { fliesLeft, poleRises } from './flagLayout'
import SkyDome from './SkyDome'
import Surroundings from './Surroundings'

import { facingFor, HILL, HOME_DIR, live, MAX_HEIGHT, motion, origin } from './layout'
import { applyGlows, night } from './night'
import { districtOf, SCENE, STREETS } from '../theme'
import { isPhone, qualityTier } from '../lib/device'
import { shown, useCompanyYear, useRival, useStore } from '../store'

// Where the sun is: low in the west-ish sky, about 28 degrees up.
const SUN = new THREE.Vector3(8, 4.6, 4.4).normalize()
// How much the haze is pushed back (0 to 1); raised during flights between districts.
const haze = { lift: 0 }

// In a duel, how far each of a pair of towers stands from the middle of its lot
const DUEL_DX = 0.34

/** The picture settings to use, best first; each step is lighter than the one before: less sharp (down to 1x), then
 *  without shadows. Only weaker devices go below 1x, as that looks blurry. The colours are the same at every step. */
function qualitySteps(tier) {
  const sharp = tier === 'minimal' ? 1 : Math.min(window.devicePixelRatio || 1, isPhone() ? 2 : 1.5)
  const shadows = tier !== 'minimal'
  const steps = [{ dpr: sharp, shadows }]
  for (let dpr = sharp - 0.25; dpr > 1; dpr -= 0.25) steps.push({ dpr, shadows })
  if (sharp > 1) steps.push({ dpr: 1, shadows })
  if (shadows) steps.push({ dpr: Math.min(sharp, 1), shadows: false })
  if (tier !== 'high') steps.push({ dpr: 0.75, shadows: false })
  return steps
}

export default function Scene() {
  const [tier] = useState(qualityTier)
  const low = tier !== 'high'
  // Sharpness: phones draw at up to 2x, so the small writing on the flags stays crisp on their tiny,
  // dense screens; computers at up to 1.5x (plenty on a big screen, and far lighter on a laptop's
  // graphics); 1x with no graphics chip at all.
  const [steps] = useState(() => qualitySteps(tier))
  const [step, setStep] = useState(0) // 0 is the best picture this device gets
  const { dpr, shadows } = steps[step]
  const pace = useRef({ good: 0, raisedAt: -Infinity, failed: {} })
  const [autoRotate, setAutoRotate] = useState(true)
  const selected = useStore((s) => s.selected)
  const traveling = useStore((s) => s.traveling)
  const hemi = useRef(), sunLight = useRef()

  return (
    <>
    <Canvas
      dpr={dpr}
      shadows={shadows ? 'percentage' : false}
      gl={{ antialias: true, toneMappingExposure: 0.95 }}
      camera={{ position: [5, 9, 16], fov: 36, near: 0.5, far: 1200 }}
      onPointerMissed={() => useStore.getState().select(null)}
    >
      {/* If the frame rate drops, step the picture down until it runs smoothly. Once it has run smoothly for
          a while, step back up: a slow spell is often just the computer being busy with something else. A step
          that turns out too heavy twice is not tried again, so the look doesn't keep changing back and forth. */}
      <PerformanceMonitor
        bounds={() => [40, 55]}
        onDecline={({ fps }) => {
          // about one frame a second isn't a slow device: the browser does that when another window covers the page
          if (fps <= 3 && tier !== 'minimal') return
          const p = pace.current
          if (performance.now() - p.raisedAt < 10000) p.failed[step] = (p.failed[step] ?? 0) + 1
          p.good = 0
          setStep((n) => Math.min(n + 1, steps.length - 1))
        }}
        onIncline={() => { // called about every 2.5 seconds while it runs smoothly
          const p = pace.current
          if (step === 0 || p.failed[step - 1] >= 2 || ++p.good < 3) return
          p.good = 0
          p.raisedAt = performance.now()
          setStep((n) => Math.max(n - 1, 0))
        }}
      />

      <SkyDome sun={SUN} />
      {/* Haze around the district you are in: the rest of the island fades away (see FocusFog) */}
      <fog attach="fog" args={[SCENE.fog, 30, 55]} />
      <FocusFog />
      {/* Reflections and soft light come from the same sky, so the glass mirrors it */}
      <Environment resolution={128} frames={1} environmentIntensity={0.85}>
        <SkyDome sun={SUN} still />
      </Environment>
      <hemisphereLight ref={hemi} args={[SCENE.sky, SCENE.bounce, 0.45]} />
      <NightRig hemi={hemi} sun={sunLight} />
      <SunLight
        lightRef={sunLight}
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

      {shadows && <ShadowPacer />}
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
    </Canvas>
    </>
  )
}

function City({ low }) {
  const { company, year, max, meta, per100 } = useCompanyYear()
  const rival = useRival() // the duel: a second company beside this one, on one shared scale
  const ticker = useStore((s) => s.ticker)
  const traveling = useStore((s) => s.traveling)
  const top = per100 ? max : Math.max(max, rival?.max ?? 0)
  const scale = top ? MAX_HEIGHT / top : 0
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

  const h = (x) => (x == null ? 0 : Math.min(Math.abs(x) * scale, MAX_HEIGHT * 1.2))
  const flagSize = portrait ? 1.3 : 1.15 // larger on phones, so the names can be read
  let rises = {} // phones: extra pole height, so no flag covers another
  if (portrait) {
    const poles = {}
    for (const metric of STREETS.flatMap((st) => st.metrics)) {
      const v = shown(year, metric, per100)
      const mine = h(v), other = rival ? h(shown(rival.year, metric, per100)) : 0
      // (in a duel the shared flag stands on the taller of the two towers)
      poles[metric] = { top: Math.max(mine, other), dx: rival ? (other > mine ? DUEL_DX : -DUEL_DX) : 0, size: flagSize * (v == null ? NO_TOWER_FLAG : 1) }
    }
    rises = poleRises(poles)
  }

  let order = 0
  return (
    <group rotation-y={portrait ? -Math.PI / 2 : 0}>
      <Surroundings low={low} districts={drawn} />
      <group position={[origin.x, HILL, origin.z]}>{/* the towers stand on the hill */}
      {STREETS.flatMap((street) => street.metrics).map((metric) => {
        const v = shown(year, metric, per100)
        const rv = rival ? shown(rival.year, metric, per100) : null
        // in a duel: the shared flag shows both amounts (it is only repainted when the writing changes)
        const pair = rival ? [{ name: meta.name, value: v, color: meta.color }, { name: rival.meta.name, value: rv, color: rival.meta.color }] : null
        const n = order++
        return (
          <group key={metric}>
            <Building
              metric={metric}
              value={v}
              height={h(v)}
              style={meta.style}
              ready={!!company && !!year}
              order={n}
              ticker={ticker}
              facing={facing}
              flagSize={flagSize}
              flagLeft={portrait && fliesLeft(metric)}
              flagRise={rises[metric]}
              slim={rival ? 0.6 : 1}
              dx={rival ? -DUEL_DX : 0}
              pair={pair}
            />
            {rival && (
              <Building metric={metric} value={rv} height={h(rv)} style={rival.meta.style} ready order={n} ticker={rival.ticker}
                facing={facing} slim={0.6} dx={DUEL_DX} second />
            )}
          </group>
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
  // the time machine, and the Duel row that floats just above it
  const dock = Math.min(document.querySelector('.dock')?.getBoundingClientRect().top ?? H, document.querySelector('.dock-top')?.getBoundingClientRect().top ?? H)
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
  const freeBottom = useRef(null) // the bottom of the free space (the top of the bar at the bottom), in pixels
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
    // Aim low, near the foot of the towers: the city sits a little higher in the picture, so the front row and
    // its flags stay clear of the bar at the bottom (the very tallest towers may run off the top; zoom out for them)
    const target = portrait ? new THREE.Vector3(-cz, 3.0 + HILL, cx) : new THREE.Vector3(cx, 2.8 + HILL, cz) // the city is turned on tall screens
    home.current = { target, dist, dir }
    const moved = district && lastDistrict.current && lastDistrict.current !== district.id
    if (district) lastDistrict.current = district.id
    offset.current.goalX = size.width / 2 - (free.left + fw / 2)
    offset.current.goalY = size.height / 2 - (free.top + fh / 2)
    freeBottom.current = free.bottom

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
    // The picture holds still. It only slides up, and only as far as needed, if the foot of a tower would
    // otherwise drop behind the bar at the bottom (when tilted or zoomed right in). How tall the towers are
    // never moves it (not while flying, or while looking at one building).
    let goalY = o.goalY
    const foot = !travel.current && !useStore.getState().selected && freeBottom.current != null && lowestFoot(camera, size)
    if (foot) goalY = Math.min(Math.max(o.goalY, foot + 14 - freeBottom.current), o.goalY + size.height * 0.3)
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

/** How far down the screen the lowest tower foot in the current district sits, in pixels from the top of the
 *  whole picture (before it is slid into the free space), or null if there is nothing to measure. */
const point = new THREE.Vector3()
function lowestFoot(camera, size) {
  const portrait = size.width < size.height
  const k = 1 / Math.tan((camera.fov * Math.PI) / 360)
  let low = -Infinity
  for (const b of Object.values(live)) {
    if (portrait) point.set(-b.z, b.y, b.x) // the city is turned on tall screens
    else point.set(b.x, b.y, b.z)
    point.applyMatrix4(camera.matrixWorldInverse)
    if (point.z > -0.5) continue // behind the camera
    low = Math.max(low, ((1 - (point.y / -point.z) * k) / 2) * size.height)
  }
  return low > -Infinity ? low : null
}

/** The sun: follows the point the camera looks at (gliding along with it on a flight), so its shadows are always sharp where you look. */
function SunLight({ lightRef, ...props }) {
  const own = useRef()
  const light = lightRef ?? own
  const target = useMemo(() => new THREE.Object3D(), [])
  useFrame(({ controls }) => {
    if (!light.current || !controls) return
    if (light.current.target !== target) light.current.target = target
    // step in whole shadow-map pixels (22 units / 2048), so shadow edges don't shimmer as it moves
    const px = 22 / 2048
    const x = Math.round(controls.target.x / px) * px, z = Math.round(controls.target.z / px) * px
    if (x !== target.position.x || z !== target.position.z) motion.last = performance.now() // the shadows move with it
    target.position.set(x, 0, z)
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

/**
 * Day and night: eases night.t towards the button's choice (about two seconds),
 * and with it the sunlight (warm by day, a dim blue moonlight at night), the
 * light from the sky, the haze and how much the glass reflects the sky. Lights
 * in windows and lamps follow the same number (see night.js).
 */
const LIGHT = {
  day: { sun: new THREE.Color(SCENE.sun), sky: new THREE.Color(SCENE.sky), bounce: new THREE.Color(SCENE.bounce), fog: new THREE.Color(SCENE.fog), sunI: 3.8, skyI: 0.45, env: 0.85 },
  night: { sun: new THREE.Color(SCENE.moon), sky: new THREE.Color(SCENE.nightSky), bounce: new THREE.Color(SCENE.nightBounce), fog: new THREE.Color(SCENE.nightFog), sunI: 1.15, skyI: 0.62, env: 0.22 }, // bright enough that streets and roofs still read
}
function NightRig({ hemi, sun }) {
  const wanted = useStore((s) => (s.night ? 1 : 0))
  const done = useRef(-1)
  useFrame(({ scene }, dt) => {
    easing.damp(night, 't', wanted, 0.45, Math.min(dt, 1 / 30))
    if (Math.abs(night.t - wanted) < 0.001) night.t = wanted
    applyGlows(night.t) // (every frame: lamps and windows that just appeared pick it up too)
    if (done.current === night.t) return // settled: nothing else to change
    done.current = night.t
    const t = night.t, d = LIGHT.day, n = LIGHT.night
    if (sun.current) { sun.current.color.copy(d.sun).lerp(n.sun, t); sun.current.intensity = d.sunI + (n.sunI - d.sunI) * t }
    if (hemi.current) {
      hemi.current.color.copy(d.sky).lerp(n.sky, t)
      hemi.current.groundColor.copy(d.bounce).lerp(n.bounce, t)
      hemi.current.intensity = d.skyI + (n.skyI - d.skyI) * t
    }
    scene.fog?.color.copy(d.fog).lerp(n.fog, t)
    scene.environmentIntensity = d.env + (n.env - d.env) * t
  })
  return null
}

/**
 * Shadows are redrawn every frame only while something that casts one is moving
 * (towers growing or sinking, the sun following the view). When everything stands
 * still they are redrawn every third frame (enough for the slow big wheel), which
 * leaves the graphics chip much more room for everything else.
 */
function ShadowPacer() {
  const frame = useRef(0)
  useFrame(({ gl }) => {
    gl.shadowMap.autoUpdate = false
    const moving = performance.now() - motion.last < 250
    if (moving || ++frame.current % 3 === 0) gl.shadowMap.needsUpdate = true
  }, -1) // before the frame is drawn
  const gl = useThree((st) => st.gl)
  useEffect(() => () => { gl.shadowMap.autoUpdate = true }, [gl]) // back to every frame if this is switched off
  return null
}
