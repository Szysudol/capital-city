// One building in the city. Its height is the dollar value of one metric.
// When the year changes, it smoothly grows or shrinks to the new height.

import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { easing } from 'maath'
import * as THREE from 'three'
import { facade, glow } from './textures'
import { METRIC_INFO, SCENE } from '../theme'
import { placeLabel } from './Labels'
import { useStore } from '../store'

const SIZE = 0.9
// Box with its base at y=0, so scaling its height grows it upward from the ground.
const box = new THREE.BoxGeometry(SIZE, 1, SIZE).translate(0, 0.5, 0)
const outline = new THREE.EdgesGeometry(new THREE.BoxGeometry(SIZE, 0.02, SIZE))

export default function Building({ metric, value, height, position, tier, reduce }) {
  const mesh = useRef()
  const group = useRef()
  const material = useRef()
  const hovered = useStore((s) => s.hovered === metric)
  const selected = useStore((s) => s.selected === metric)
  const anySelected = useStore((s) => s.selected !== null)
  const { hover, select } = useStore.getState()

  const info = METRIC_INFO[metric]
  const missing = value == null
  const color = value < 0 ? SCENE.loss : info.color
  const target = missing ? 0.001 : Math.max(height, 0.04)

  // Each building gets its own copy of the window textures so the windows can
  // repeat to match its height (the image itself is shared, so this is cheap).
  const maps = useMemo(() => {
    if (tier === 'low') return null
    return { map: facade.clone(), emissiveMap: glow.clone() }
  }, [tier])

  const tmpColor = useMemo(() => new THREE.Color(), [])

  useFrame((state, dt) => {
    const m = mesh.current
    if (!m) return
    const lift = selected ? 0.25 : hovered ? 0.1 : 0
    if (reduce) {
      m.scale.y = target
      m.position.y = lift
    } else {
      easing.damp(m.scale, 'y', target, 0.35, dt)
      easing.damp(m.position, 'y', lift, 0.15, dt)
    }
    const h = m.scale.y
    if (maps) {
      maps.map.repeat.set(1, h * 1.4)
      maps.emissiveMap.repeat.set(1, h * 1.4)
    }
    placeLabel(metric, group.current, m.position.y + h + 0.42, state.camera, state.size)
    // Dim the other buildings when one is selected, so the selected one pops.
    const mat = material.current
    if (mat) {
      const dim = anySelected && !selected ? 0.35 : 1
      tmpColor.set(color).multiplyScalar(dim)
      easing.dampC(mat.color, tmpColor, 0.2, dt)
      mat.emissiveIntensity = (selected || hovered ? 1.1 : 0.55) * dim
    }
  })

  const onOver = (e) => { e.stopPropagation(); hover(metric); document.body.style.cursor = 'pointer' }
  const onOut = () => { hover(null); document.body.style.cursor = '' }
  const onClick = (e) => { e.stopPropagation(); select(selected ? null : metric) }

  return (
    <group ref={group} position={position}>
      <mesh
        ref={mesh}
        geometry={box}
        scale={[1, 0.001, 1]}
        castShadow={tier === 'high'}
        receiveShadow={tier === 'high'}
        onPointerOver={onOver}
        onPointerOut={onOut}
        onClick={onClick}
      >
        <meshStandardMaterial
          ref={material}
          color={color}
          roughness={0.55}
          metalness={0.1}
          map={maps?.map ?? null}
          emissive={maps ? SCENE.windowGlow : '#000000'}
          emissiveMap={maps?.emissiveMap ?? null}
        />
      </mesh>

      {/* Missing data: an empty dashed lot instead of a building */}
      {missing && (
        <lineSegments geometry={outline} position={[0, 0.01, 0]}>
          <lineBasicMaterial color={SCENE.missing} />
        </lineSegments>
      )}

    </group>
  )
}
