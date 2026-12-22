// The flag on top of each tower: the amount and what it is, in plain words.
//
// It is part of the 3D city, so it stays put on its roof as you turn the
// camera (no floating, no jumping about), and nearer towers simply pass in
// front of it. The cloth is light with dark writing, so it reads clearly
// without shouting over the towers. It faces the way the camera starts out,
// and has writing on both sides. Where a tower stands in front of a flag, the
// flag shows faintly through it, so it can still be read.

import { forwardRef, useEffect, useMemo, useRef } from 'react'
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

// The flag is drawn on a 600 x 456 layout, painted at 1.5x that so the writing stays sharp up close.
const LAYOUT_W = 600, LAYOUT_H = 456, SHARP = 1.5

/** Paint the flag: a thin bar in the row's colour, the amount in that colour, and the plain name in large bold type. */
function paint(ctx, { metric, value, row, per100 }) {
  const W = LAYOUT_W, H = LAYOUT_H
  const ink = ROW_COLORS[row] ?? ROW_COLORS[0]
  ctx.setTransform(SHARP, 0, 0, SHARP, 0, 0)
  ctx.clearRect(0, 0, W, H)
  ctx.fillStyle = value < 0 ? '#ffd9de' : '#ffffff' // a below-zero amount gets a faint pink cloth
  ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = ink
  ctx.fillRect(0, 0, W, 22)            // the row's colour along the top
  ctx.fillStyle = 'rgba(0,0,0,0.08)'
  ctx.fillRect(0, H - 5, W, 5)

  const left = 34, right = W - 30
  const amount = value == null ? 'n/a' : per100 ? perHundred(value) : money(value)
  // the amount, as large as fits (it leaves most of the flag to the name below)
  let size = 124
  ctx.font = `700 ${size}px ${FONT}`
  while (size > 60 && ctx.measureText(amount).width > right - left) { size -= 6; ctx.font = `700 ${size}px ${FONT}` }
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = value == null ? '#9a9da2' : value < 0 ? '#b3362c' : ink
  ctx.fillText(amount, left, 22 + size * 0.86)

  // a hairline, then the plain name: dark, bold and as big as fits in what is left
  const y = 22 + size * 0.86 + 22
  ctx.fillStyle = 'rgba(0,0,0,0.14)'
  ctx.fillRect(left, y - 2, right - left, 3)
  const name = METRIC_INFO[metric]?.plain ?? metric
  const lines = wrap(ctx, name, right - left, H - 12 - y, 100)
  ctx.fillStyle = '#121417'
  lines.text.forEach((line, i) => ctx.fillText(line, left, y + lines.size * 0.92 + i * lines.size * 1.0))
}

/** Writing that reads on white: very light brand colours are darkened. */
function readable(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
  const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255
  if (lum < 0.62) return hex
  const k = 0.55 / lum
  return `rgb(${Math.round(r * k)}, ${Math.round(g * k)}, ${Math.round(b * k)})`
}

/** The duel's shared flag: a bar in each company's colour, each company's amount on its own line, then the plain name. */
function paintPair(ctx, { metric, pair, per100 }) {
  const W = LAYOUT_W, H = LAYOUT_H
  ctx.setTransform(SHARP, 0, 0, SHARP, 0, 0)
  ctx.clearRect(0, 0, W, H)
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, W, H)
  pair.forEach((p, i) => { ctx.fillStyle = p.color; ctx.fillRect((i * W) / 2, 0, W / 2, 22) })
  ctx.fillStyle = 'rgba(0,0,0,0.08)'
  ctx.fillRect(0, H - 5, W, 5)
  const left = 34, right = W - 30
  let y = 22
  ctx.textBaseline = 'alphabetic'
  for (const p of pair) {
    const amount = p.value == null ? 'n/a' : per100 ? perHundred(p.value) : money(p.value)
    const row = 104
    let size = 92
    ctx.font = `700 ${size}px ${FONT}`
    while (size > 44 && ctx.measureText(amount).width > (right - left) * 0.6) { size -= 4; ctx.font = `700 ${size}px ${FONT}` }
    ctx.textAlign = 'right'
    ctx.fillStyle = p.value == null ? '#9a9da2' : p.value < 0 ? '#b3362c' : readable(p.color)
    ctx.fillText(amount, right, y + row * 0.78)
    const amountW = ctx.measureText(amount).width
    let ns = 66 // the company's name, as big as fits beside its amount
    ctx.font = `700 ${ns}px ${FONT}`
    while (ns > 34 && ctx.measureText(p.name).width > right - left - amountW - 20) { ns -= 3; ctx.font = `700 ${ns}px ${FONT}` }
    ctx.textAlign = 'left'
    ctx.fillStyle = '#121417'
    ctx.fillText(p.name, left, y + row * 0.76)
    y += row
  }
  y += 12
  ctx.fillStyle = 'rgba(0,0,0,0.14)'
  ctx.fillRect(left, y - 2, right - left, 3)
  const lines = wrap(ctx, METRIC_INFO[metric]?.plain ?? metric, right - left, H - 12 - y, 76)
  ctx.textAlign = 'left'
  ctx.fillStyle = '#121417'
  lines.text.forEach((line, i) => ctx.fillText(line, left, y + lines.size * 0.92 + i * lines.size * 1.0))
}

/** Break a name into lines (at most three), using the biggest size (up to max) whose lines fit the width and height. */
function wrap(ctx, text, width, height, max) {
  const words = text.split(' ')
  for (let size = max; size >= 36; size -= 4) {
    ctx.font = `700 ${size}px ${FONT}`
    const lines = []
    for (const w of words) {
      const last = lines.length - 1
      if (last >= 0 && ctx.measureText(`${lines[last]} ${w}`).width <= width) lines[last] += ` ${w}`
      else lines.push(w)
    }
    const tall = size * 0.92 + (lines.length - 1) * size + size * 0.24 // first line, the rest, and the tails of g, p, y
    if (lines.length <= 3 && tall <= height && lines.every((l) => ctx.measureText(l).width <= width)) return { text: lines, size }
  }
  ctx.font = `700 36px ${FONT}`
  return { text: [text], size: 36 }
}

// how many flags may be repainted (and sent to the graphics chip) in one frame
const PAINTS_PER_FRAME = 3
const budget = { frame: -1, left: 0 }
let fontReady = false // once the flag font has loaded, flags only repaint when their writing changes

/** left: it flies to the left of its pole. rise: extra pole height (see flagLayout.js). */
const Flag = forwardRef(function Flag({ metric, value, facing, pair, left = false, rise = 0 }, ref) {
  const pole = useRef(), top = useRef()
  const reach = useRef({ rise })
  const row = STREETS.findIndex((s) => s.metrics.includes(metric))
  const selected = useStore((s) => s.selected === metric)
  const anySelected = useStore((s) => s.selected !== null)
  const per100 = useStore((s) => s.per100)

  const { tex, cloth, ghost } = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = LAYOUT_W * SHARP
    canvas.height = LAYOUT_H * SHARP
    // a plain (CPU) canvas: handing it to the graphics chip is a quick copy, where a
    // GPU-drawn one makes the browser stop and sync, a visible hitch every quarter
    canvas.getContext('2d', { willReadFrequently: true })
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

  // Repaint when the writing changes, and once the font has loaded. Only a
  // changed flag is repainted, and while playing through time the repaints are
  // spread out (a few flags a frame), so a new quarter doesn't land all at once.
  const pending = useRef(null)
  const painted = useRef(null)
  useEffect(() => {
    const say = (v) => (v == null ? 'n/a' : per100 ? perHundred(v) : money(v))
    const key = pair
      ? `${metric}|${pair.map((p) => `${p.name}:${say(p.value)}:${p.value < 0}:${p.color}`).join('|')}`
      : `${metric}|${say(value)}|${value < 0}|${row}`
    const draw = (force) => {
      if (!force && painted.current === key) return
      painted.current = key
      const ctx = tex.image.getContext('2d', { willReadFrequently: true })
      if (pair) paintPair(ctx, { metric, pair, per100 })
      else paint(ctx, { metric, value, row, per100 })
      tex.needsUpdate = true
    }
    if (painted.current === null) draw() // the first painting is right away, so no flag is ever blank
    else pending.current = draw
    let live = true
    if (!fontReady) document.fonts?.load(`700 100px ${FONT}`).then(() => { fontReady = true; if (live) pending.current = () => draw(true) })
    return () => { live = false }
  }, [metric, value, row, per100, tex, pair])

  useEffect(() => () => { tex.dispose(); cloth.dispose(); ghost.dispose() }, [tex, cloth, ghost])

  // Fade with its tower when another one is picked, and ease the pole to its height.
  useFrame((state, dt) => {
    easing.damp(reach.current, 'rise', rise, 0.25, Math.min(dt, 1 / 30))
    pole.current.scale.y = 1 + reach.current.rise / POLE
    top.current.position.y = reach.current.rise
    if (pending.current) {
      const frame = state.clock.elapsedTime
      if (budget.frame !== frame) { budget.frame = frame; budget.left = PAINTS_PER_FRAME }
      if (budget.left > 0) { budget.left--; const draw = pending.current; pending.current = null; draw() }
    }
    easing.damp(cloth, 'opacity', anySelected && !selected ? 0.15 : 1, 0.2, Math.min(dt, 1 / 30))
    ghost.opacity = cloth.opacity * 0.5
  })

  return (
    <group ref={ref}>
      <group rotation-y={facing}>
        <mesh ref={pole} geometry={poleGeo} material={poleMat} castShadow />
        <group ref={top}>
        <mesh geometry={knobGeo} material={knobMat} position-y={POLE + 0.02} />
        <group position-x={left ? -(FLAG_W + 0.036) : 0}>
        <mesh geometry={clothGeo} material={cloth} castShadow />
        {/* the other side: the same writing, readable from behind */}
        <mesh geometry={clothGeo} material={cloth} rotation-y={Math.PI} position-x={FLAG_W + 0.036} />
        <mesh geometry={clothGeo} material={ghost} renderOrder={-1} />
        <mesh geometry={clothGeo} material={ghost} rotation-y={Math.PI} position-x={FLAG_W + 0.036} renderOrder={-1} />
        </group>
        </group>
      </group>
    </group>
  )
})

export default Flag
