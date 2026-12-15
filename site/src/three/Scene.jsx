// The 3D "Money City". This file is loaded separately (lazily) so the rest of
// the page appears instantly while the 3D library downloads.

import { useEffect, useMemo, useState } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { OrbitControls, PerformanceMonitor } from '@react-three/drei'
import * as THREE from 'three'
import Building from './Building'
import { streetTexture } from './textures'
import { SCENE, STREETS } from '../theme'
import { qualityTier, useReducedMotion } from '../lib/device'
import { useCompanyYear, useStore, value } from '../store'

const SPACING = 1.45      // distance between buildings
const STREET_GAP = 3.6    // distance between the two streets
const MAX_HEIGHT = 5      // height of the company's largest number ever

export default function Scene() {
  const [tier] = useState(qualityTier)
  const [dpr, setDpr] = useState(tier === 'low' ? 1.25 : 1.75)
  const reduce = useReducedMotion()
  const [autoRotate, setAutoRotate] = useState(true)

  return (
    <Canvas
      dpr={dpr}
      shadows="percentage"
      camera={{ position: [5, 5, 10], fov: 40 }}
      onPointerMissed={() => useStore.getState().select(null)}
    >
      {/* If the frame rate drops, render at a lower resolution */}
      <PerformanceMonitor onDecline={() => setDpr(1)} />
      <color attach="background" args={[SCENE.background]} />
      <fog attach="fog" args={[SCENE.background, 22, 46]} />

      {/* Daylight: blue sky above, warm bounce light from the ground, and a low afternoon sun */}
      <hemisphereLight args={[SCENE.sky, SCENE.bounce, 1.1]} />
      <directionalLight
        color={SCENE.sun}
        position={[7, 11, 6]}
        intensity={2.6}
        castShadow
        shadow-mapSize={tier === 'low' ? [1024, 1024] : [2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
        shadow-camera-left={-9}
        shadow-camera-right={9}
        shadow-camera-top={9}
        shadow-camera-bottom={-9}
        shadow-camera-far={40}
      />

      <City reduce={reduce} />
      <FitCamera />
      <OrbitControls
        makeDefault
        enablePan={false}
        minPolarAngle={0.35}
        maxPolarAngle={1.4}
        minDistance={6}
        maxDistance={32}
        autoRotate={autoRotate && !reduce}
        autoRotateSpeed={0.175}
        onStart={() => setAutoRotate(false)} // stop spinning once the visitor takes over
      />
    </Canvas>
  )
}

function City({ reduce }) {
  const { year, max, meta } = useCompanyYear()
  const scale = max ? MAX_HEIGHT / max : 0
  // On tall screens (phones), turn the city so the streets run away from the
  // viewer: it then fills the screen's height instead of being squeezed sideways.
  const portrait = useThree((s) => s.size.width < s.size.height)
  if (!meta) return null

  return (
    <group rotation-y={portrait ? -Math.PI / 2 : 0}>
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[80, 80]} />
        <meshStandardMaterial color={SCENE.ground} roughness={1} />
      </mesh>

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
            {street.metrics.map((metric, i) => {
              const v = value(year, metric)
              return (
                <Building
                  key={metric}
                  metric={metric}
                  value={v}
                  height={v == null ? 0 : Math.abs(v) * scale}
                  position={[(i - (street.metrics.length - 1) / 2) * SPACING, 0, 0]}
                  style={meta.style}
                  reduce={reduce}
                  signTurn={portrait ? Math.PI / 2 : 0} // keep signs facing the viewer when the city is turned
                />
              )
            })}
          </group>
        )
      })}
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

/** Place the camera just far enough back that the whole city fits on screen,
 *  whatever the screen shape (tall phone or wide desktop). */
function FitCamera() {
  const { camera, size } = useThree()
  const controls = useThree((s) => s.controls)
  useEffect(() => {
    const portrait = size.width < size.height
    const vertical = (camera.fov * Math.PI) / 180
    const horizontal = 2 * Math.atan(Math.tan(vertical / 2) * (size.width / size.height))
    const radius = portrait ? 4.5 : 7.4 // rough half-size of the city as seen from the camera
    const distance = radius / Math.sin(Math.min(vertical, horizontal) / 2)
    const direction = portrait ? [-0.8, 6, 10] : [5, 5.5, 10]
    const target = new THREE.Vector3(0, portrait ? 1.3 : 2.3, 0)
    camera.position.set(...direction).setLength(distance).add(target)
    if (controls) { controls.target.copy(target); controls.update() }
  }, [camera, controls, size.width, size.height])
  return null
}
