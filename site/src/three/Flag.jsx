// The flag on top of each tower: the amount and what it is, in plain words.
//
// It is part of the 3D city, so it stays put on its roof as you turn the
// camera (no floating, no jumping about), and nearer towers simply pass in
// front of it. The cloth is light with dark writing, so it reads clearly
// without shouting over the towers. It faces the way the camera starts out,
// and has writing on both sides. Where a tower stands in front of a flag, the
// flag shows faintly through it, so it can still be read.

import { forwardRef, useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { easing } from 'maath'
import * as THREE from 'three'
import { METRIC_INFO, ROW_COLORS, STREETS } from '../theme'
import { money, perHundred } from '../lib/format'
import { useStore } from '../store'

export const FLAG_W = 1.25, FLAG_H = 0.95, POLE = 1.3
const FONT = '"Josefin Sans Variable", "Josefin Sans", system-ui, sans-serif'

const poleGeo = new THREE.CylinderGeometry(0.014, 0.018, POLE, 8).translate(0, POLE / 2, 0)
const knobGeo = new THREE.SphereGeometry(0.035, 12, 8)
const clothGeo = new THREE.PlaneGeometry(FLAG_W, FLAG_H).translate(FLAG_W / 2 + 0.018, POLE - FLAG_H / 2 - 0.03, 0)
const poleMat = new THREE.MeshStandardMaterial({ color: '#d9dcdf', roughness: 0.3, metalness: 0.8 })
const knobMat = new THREE.MeshStandardMaterial({ color: '#d9dcdf', roughness: 0.3, metalness: 0.8 })

/** Paint the flag: a thin bar in the row's colour, the amount in that colour, and the plain name. */
function paint(ctx, { metric, value, row, per100 }) {
  const W = ctx.canvas.width, H = ctx.canvas.height
  const ink = ROW_COLORS[row] ?? ROW_COLORS[0]
  ctx.clearRect(0, 0, W, H)
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = ink
  ctx.fillRect(0, 0, W, 22)            // the row's colour along the top
  ctx.fillStyle = 'rgba(0,0,0,0.08)'
  ctx.fillRect(0, H - 5, W, 5)

  const left = 40, right = W - 36
  const amount = value == null ? 'n/a' : per100 ? perHundred(value) : money(value)
  // the amount, as large as fits
  let size = 196
  ctx.font = `700 ${size}px ${FONT}`
  while (size > 60 && ctx.measureText(amount).width > right - left) { size -= 6; ctx.font = `700 ${size}px ${FONT}` }
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = value == null ? '#9a9da2' : value < 0 ? '#b3362c' : ink
  ctx.fillText(amount, left, 22 + size * 0.86)

  // a hairline, then the plain name, on up to two lines
  const y = 22 + size * 0.86 + 34
  ctx.fillStyle = 'rgba(0,0,0,0.12)'
  ctx.fillRect(left, y - 4, right - left, 3)
  const name = METRIC_INFO[metric]?.plain ?? metric
  const lines = wrap(ctx, name, right - left, 100)
  ctx.fillStyle = '#2b2f34'
  lines.text.forEach((line, i) => ctx.fillText(line, left, y + lines.size * 0.95 + i * lines.size * 1.06))
}

/** Split a name into at most two lines, using the biggest size (up to max) that fits. */
function wrap(ctx, text, width, max) {
  const words = text.split(' ')
  for (let size = max; size >= 40; size -= 4) {
    ctx.font = `600 ${size}px ${FONT}`
    if (ctx.measureText(text).width <= width) return { text: [text], size }
    for (let k = words.length - 1; k > 0; k--) {
      const a = words.slice(0, k).join(' '), b = words.slice(k).join(' ')
      if (ctx.measureText(a).width <= width && ctx.measureText(b).width <= width) return { text: [a, b], size }
    }
  }
  return { text: [text], size: 40 }
}

const Flag = forwardRef(function Flag({ metric, value, facing }, ref) {
  const row = STREETS.findIndex((s) => s.metrics.includes(metric))
  const selected = useStore((s) => s.selected === metric)
  const anySelected = useStore((s) => s.selected !== null)
  const per100 = useStore((s) => s.per100)

  const { tex, cloth, ghost } = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 600
    canvas.height = 456
    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.anisotropy = 8
    const cloth = new THREE.MeshStandardMaterial({
      map: tex, emissiveMap: tex, emissive: '#ffffff', emissiveIntensity: 0.42, roughness: 0.95, transparent: true,
    })
    // The see-through copy: drawn only where something stands in front of the
    // flag (depthFunc: "greater"), faintly, so a flag behind a tower can still be read.
    // It is drawn before the other flags (renderOrder -1), so it shows through
    // towers but never through another flag.
    const ghost = new THREE.MeshBasicMaterial({
      map: tex, transparent: true, opacity: 0.5, depthWrite: false, depthFunc: THREE.GreaterDepth, toneMapped: false, fog: false,
    })
    return { tex, cloth, ghost }
  }, [])

  // Repaint when the amount changes, and once the font has loaded.
  useEffect(() => {
    let live = true
    const draw = () => { if (live) { paint(tex.image.getContext('2d'), { metric, value, row, per100 }); tex.needsUpdate = true } }
    draw()
    document.fonts?.load(`700 100px ${FONT}`).then(draw)
    return () => { live = false }
  }, [metric, value, row, per100, tex])

  useEffect(() => () => { tex.dispose(); cloth.dispose(); ghost.dispose() }, [tex, cloth, ghost])

  // Fade with its tower when another one is picked.
  useFrame((_, dt) => {
    easing.damp(cloth, 'opacity', anySelected && !selected ? 0.15 : 1, 0.2, Math.min(dt, 1 / 30))
    ghost.opacity = cloth.opacity * 0.5
  })

  return (
    <group ref={ref}>
      <group rotation-y={facing}>
        <mesh geometry={poleGeo} material={poleMat} castShadow />
        <mesh geometry={knobGeo} material={knobMat} position-y={POLE + 0.02} />
        <mesh geometry={clothGeo} material={cloth} castShadow />
        {/* the other side: the same writing, readable from behind */}
        <mesh geometry={clothGeo} material={cloth} rotation-y={Math.PI} position-x={FLAG_W + 0.036} />
        <mesh geometry={clothGeo} material={ghost} renderOrder={-1} />
        <mesh geometry={clothGeo} material={ghost} rotation-y={Math.PI} position-x={FLAG_W + 0.036} renderOrder={-1} />
      </group>
    </group>
  )
})

export default Flag
