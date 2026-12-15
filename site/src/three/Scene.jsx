// The 3D "Money City". This file is loaded separately (lazily) so the rest of
// the page appears instantly while the 3D library downloads.

import { useEffect, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Grid, OrbitControls, PerformanceMonitor } from '@react-three/drei'
import { LabelLayer, placeLabel } from './Labels'
import Building from './Building'
import { SCENE, STREETS } from '../theme'
import { qualityTier, useReducedMotion } from '../lib/device'
import { useCompanyYear, useStore, value } from '../store'

const SPACING = 1.3       // distance between buildings
const STREET_GAP = 3.4    // distance between the two streets
const MAX_HEIGHT = 5      // height of the company's largest number ever

export default function Scene() {
  const [tier] = useState(qualityTier)
  const [dpr, setDpr] = useState(tier === 'low' ? 1.25 : 1.75)
  const reduce = useReducedMotion()
  const [autoRotate, setAutoRotate] = useState(true)

  return (
    <>
    <Canvas
      dpr={dpr}
      shadows={tier === 'high'}
      camera={{ position: [5, 5, 10], fov: 40 }}
      onPointerMissed={() => useStore.getState().select(null)}
    >
      {/* If the frame rate drops, render at a lower resolution */}
      <PerformanceMonitor onDecline={() => setDpr(1)} />
      <color attach="background" args={[SCENE.background]} />
      <fog attach="fog" args={[SCENE.background, 16, 34]} />
      <hemisphereLight args={['#cfd8ff', '#20222a', 0.9]} />
      <directionalLight
        position={[6, 10, 4]}
        intensity={1.6}
        castShadow={tier === 'high'}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
      />

      <City tier={tier} reduce={reduce} />
      <FitCamera />
      <OrbitControls
        makeDefault
        target={[0, 1.4, 0]}
        enablePan={false}
        minPolarAngle={0.35}
        maxPolarAngle={1.4}
        minDistance={6}
        maxDistance={32}
        autoRotate={autoRotate && !reduce}
        autoRotateSpeed={0.35}
        onStart={() => setAutoRotate(false)} // stop spinning once the visitor takes over
      />
    </Canvas>
    <LabelLayer />
    </>
  )
}

function City({ tier, reduce }) {
  const { year, max } = useCompanyYear()
  const scale = max ? MAX_HEIGHT / max : 0
  // On tall screens (phones), turn the city so the streets run away from the
  // viewer: it then fills the screen's height instead of being squeezed sideways.
  const portrait = useThree((s) => s.size.width < s.size.height)

  return (
    <group rotation-y={portrait ? -Math.PI / 2 : 0}>
      {/* Ground and the two streets */}
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[60, 60]} />
        <meshStandardMaterial color={SCENE.ground} roughness={1} />
      </mesh>
      {tier === 'high' && (
        <Grid position-y={0.005} args={[40, 40]} cellSize={0.65} cellThickness={0.5} sectionSize={3.25}
              cellColor="#22252e" sectionColor="#2b2f3a" fadeDistance={26} infiniteGrid />
      )}

      {STREETS.map((street, row) => {
        const z = (row - 0.5) * STREET_GAP
        const width = street.metrics.length * SPACING
        return (
          <group key={street.id} position={[0, 0, z]}>
            <mesh rotation-x={-Math.PI / 2} position-y={0.01} receiveShadow>
              <planeGeometry args={[width + 0.6, 1.6]} />
              <meshStandardMaterial color={SCENE.street} roughness={1} />
            </mesh>
            <StreetLabel id={street.id} position={[-width / 2 - 0.2, 0.02, 1.05]} />
            {street.metrics.map((metric, i) => {
              const v = value(year, metric)
              return (
                <Building
                  key={metric}
                  metric={metric}
                  value={v}
                  height={v == null ? 0 : Math.abs(v) * scale}
                  position={[(i - (street.metrics.length - 1) / 2) * SPACING, 0, 0]}
                  tier={tier}
                  reduce={reduce}
                />
              )
            })}
          </group>
        )
      })}
    </group>
  )
}

/** Place the camera just far enough back that the whole city fits on screen,
 *  whatever the screen shape (tall phone or wide desktop). */
function FitCamera() {
  const { camera, size } = useThree()
  useEffect(() => {
    const portrait = size.width < size.height
    const vertical = (camera.fov * Math.PI) / 180
    const horizontal = 2 * Math.atan(Math.tan(vertical / 2) * (size.width / size.height))
    const radius = portrait ? 4.7 : 4.8 // rough half-size of the city as seen from the camera
    const distance = radius / Math.sin(Math.min(vertical, horizontal) / 2)
    const direction = portrait ? [-0.8, 6, 10] : [5, 5, 10]
    camera.position.set(...direction).setLength(distance)
  }, [camera, size.width, size.height])
  return null
}

/** An invisible point in the city that the street's name label follows. */
function StreetLabel({ id, position }) {
  const ref = useRef()
  useFrame((state) => placeLabel(`street-${id}`, ref.current, 0, state.camera, state.size))
  return <group ref={ref} position={position} />
}
