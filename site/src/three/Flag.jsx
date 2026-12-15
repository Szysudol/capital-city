// The flag on top of each tower: the amount and what it is, in plain words.
//
// It is part of the 3D city, so it stays put on its roof as you turn the
// camera (no floating, no jumping about), and nearer towers simply pass in
// front of it. The cloth is light with dark writing, so it reads clearly
// without shouting over the towers. It faces the way the camera starts out,
// and has writing on both sides.

import { forwardRef, useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { easing } from 'maath'
import * as THREE from 'three'
import { METRIC_INFO, STREETS } from '../theme'
import { money } from '../lib/format'
import { useStore } from '../store'

export const FLAG_W = 1.25, FLAG_H = 0.95, POLE = 1.3
const ROW_COLORS = ['#1d4f8c', '#1f5c45'] // match the row signs: revenue blue, cash green
const FONT = '"Josefin Sans Variable", "Josefin Sans", system-ui, sans-serif'

const poleGeo = new THREE.CylinderGeometry(0.014, 0.018, POLE, 8).translate(0, POLE / 2, 0)
const knobGeo = new THREE.SphereGeometry(0.035, 12, 8)
const clothGeo = new THREE.PlaneGeometry(FLAG_W, FLAG_H).translate(FLAG_W / 2 + 0.018, POLE - FLAG_H / 2 - 0.03, 0)
const poleMat = new THREE.MeshStandardMaterial({ color: '#d9dcdf', roughness: 0.3, metalness: 0.8 })
const knobMat = new THREE.MeshStandardMaterial({ color: '#e7b53c', roughness: 0.3, metalness: 0.7 })

/** Paint the flag: a stripe in the row's colour, a gold coin, the amount, and the plain name. */
function paint(ctx, { metric, value, row }) {
  const W = ctx.canvas.width, H = ctx.canvas.height
  ctx.clearRect(0, 0, W, H)
  ctx.fillStyle = '#faf7f0'
  ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = ROW_COLORS[row] ?? ROW_COLORS[0]
  ctx.fillRect(0, 0, 26, H)
  ctx.fillStyle = 'rgba(0,0,0,0.06)'
  ctx.fillRect(26, H - 8, W - 26, 8)

  const left = 52, right = W - 26
  const amount = value == null ? 'n/a' : money(value)
  // the amount, as large as fits next to the coin
  let size = 190
  ctx.font = `700 ${size}px ${FONT}`
  const coin = 0.62
  while (size > 60 && ctx.measureText(amount).width + size * coin * 1.25 > right - left) {
    size -= 6
    ctx.font = `700 ${size}px ${FONT}`
  }
  const base = H * 0.38
  const r = (size * coin) / 2, cx = left + r, cy = base - size * 0.33
  if (value != null) {
    ctx.fillStyle = '#e9b43c'
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill()
    ctx.strokeStyle = '#b9811c'; ctx.lineWidth = r * 0.14
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.8, 0, Math.PI * 2); ctx.stroke()
    ctx.fillStyle = '#7a4c06'
    ctx.font = `700 ${r * 1.35}px ${FONT}`
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.fillText('$', cx, cy + r * 0.1)
  }
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'
  ctx.font = `700 ${size}px ${FONT}`
  ctx.fillStyle = value == null ? '#8a8d92' : value < 0 ? '#b3362c' : '#17191c'
  ctx.fillText(amount, value == null ? left : left + r * 2 + size * 0.14, base)

  // the plain name underneath, on up to two lines
  const name = METRIC_INFO[metric]?.plain ?? metric
  const lines = wrap(ctx, name, right - left, 112)
  ctx.fillStyle = '#3c4046'
  lines.text.forEach((line, i) => ctx.fillText(line, left, H * 0.69 + i * lines.size * 1.08))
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

  const { tex, cloth } = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 600
    canvas.height = 456
    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.anisotropy = 8
    const cloth = new THREE.MeshStandardMaterial({
      map: tex, emissiveMap: tex, emissive: '#ffffff', emissiveIntensity: 0.42, roughness: 0.95, transparent: true,
    })
    return { tex, cloth }
  }, [])

  // Repaint when the amount changes, and once the font has loaded.
  useEffect(() => {
    let live = true
    const draw = () => { if (live) { paint(tex.image.getContext('2d'), { metric, value, row }); tex.needsUpdate = true } }
    draw()
    document.fonts?.load(`700 100px ${FONT}`).then(draw)
    return () => { live = false }
  }, [metric, value, row, tex])

  useEffect(() => () => { tex.dispose(); cloth.dispose() }, [tex, cloth])

  // Fade with its tower when another one is picked.
  useFrame((_, dt) => {
    easing.damp(cloth, 'opacity', anySelected && !selected ? 0.15 : 1, 0.2, Math.min(dt, 1 / 30))
  })

  return (
    <group ref={ref}>
      <group rotation-y={facing}>
        <mesh geometry={poleGeo} material={poleMat} castShadow />
        <mesh geometry={knobGeo} material={knobMat} position-y={POLE + 0.02} />
        <mesh geometry={clothGeo} material={cloth} castShadow />
        {/* the other side: the same writing, readable from behind */}
        <mesh geometry={clothGeo} material={cloth} rotation-y={Math.PI} position-x={FLAG_W + 0.036} />
      </group>
    </group>
  )
})

export default Flag
