// Textures for the city, drawn on small canvases in the browser (no image
// files to download): each company's facade pattern, the rooftop signs, and
// the street names painted on the ground.

import * as THREE from 'three'
import { METRIC_INFO } from '../theme'
import { money } from '../lib/format'

function toTexture(canvas, repeat = true) {
  const tex = new THREE.CanvasTexture(canvas)
  if (repeat) tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

function canvas(w, h) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return [c, c.getContext('2d')]
}

// A fixed pseudo-random sequence, so the facades look the same on every visit.
function seeded(seed) {
  let s = seed
  return () => ((s = (s * 16807) % 2147483647) / 2147483647)
}

/**
 * One tile of facade for a company, chosen by its building shape:
 *  rounded (Apple)   - big clean glass panes, thin frames
 *  box (Microsoft)   - a regular grid of windows in the company's colours
 *  round (Meta)      - continuous horizontal glass bands
 *  tapered (Nvidia)  - dark facade with glowing vertical slits
 *  wedge (Tesla)     - brushed steel with long ribbon windows
 */
const facadeCache = new Map()
export function facadeTexture(style) {
  const key = JSON.stringify(style)
  if (facadeCache.has(key)) return facadeCache.get(key)
  const [c, g] = canvas(128, 128)
  const rand = seeded(7)
  const win = (i) => style.windows[i % style.windows.length]
  g.fillStyle = style.facade
  g.fillRect(0, 0, 128, 128)

  if (style.shape === 'rounded') {
    for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) {
      g.fillStyle = style.glass
      g.fillRect(x * 64 + 5, y * 64 + 5, 54, 54)
      g.fillStyle = 'rgba(255,255,255,0.35)'
      g.fillRect(x * 64 + 5, y * 64 + 5, 54, 12)
    }
  } else if (style.shape === 'box') {
    let i = 0
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      g.fillStyle = rand() < 0.5 ? win(i++) : style.glass
      g.fillRect(x * 32 + 6, y * 32 + 7, 20, 18)
    }
  } else if (style.shape === 'round') {
    for (let y = 0; y < 4; y++) {
      g.fillStyle = style.glass
      g.fillRect(0, y * 32 + 6, 128, 20)
      g.fillStyle = win(0)
      for (let x = 0; x < 8; x++) if (rand() < 0.4) g.fillRect(x * 16 + 2, y * 32 + 8, 12, 16)
    }
  } else if (style.shape === 'tapered') {
    for (let x = 0; x < 6; x++) {
      g.fillStyle = style.glass
      g.fillRect(x * 21 + 6, 0, 9, 128)
      g.fillStyle = win(0)
      for (let y = 0; y < 8; y++) if (rand() < 0.45) g.fillRect(x * 21 + 6, y * 16 + 3, 9, 10)
    }
  } else {
    // wedge: brushed metal lines + ribbon windows
    g.fillStyle = 'rgba(0,0,0,0.05)'
    for (let y = 0; y < 128; y += 3) g.fillRect(0, y, 128, 1)
    for (let y = 0; y < 4; y++) {
      g.fillStyle = style.glass
      g.fillRect(4, y * 32 + 12, 120, 10)
    }
  }
  const tex = toTexture(c)
  facadeCache.set(key, tex)
  return tex
}

/** Rounded rectangle helper. */
function roundRect(g, x, y, w, h, r) {
  g.beginPath()
  g.moveTo(x + r, y)
  g.arcTo(x + w, y, x + w, y + h, r)
  g.arcTo(x + w, y + h, x, y + h, r)
  g.arcTo(x, y + h, x, y, r)
  g.arcTo(x, y, x + w, y, r)
  g.closePath()
}

/**
 * The rooftop sign for one building: icon, value and name. Returns
 * { texture, draw(value) }. draw() is called only when the value changes.
 */
export function signTexture(metric, style) {
  const W = 512, H = 224
  const [c, g] = canvas(W, H)
  const tex = toTexture(c, false)
  const icon = new Path2D(METRIC_INFO[metric].icon)

  function draw(value) {
    g.clearRect(0, 0, W, H)
    g.fillStyle = style.sign
    roundRect(g, 0, 0, W, H, 18)
    g.fill()
    // accent strip along the bottom
    g.fillStyle = value < 0 ? '#d8342c' : style.accent
    g.fillRect(0, H - 14, W, 14)
    // icon
    g.save()
    g.translate(26, 42)
    g.scale(5.2, 5.2)
    g.strokeStyle = style.accent
    g.lineWidth = 1.7
    g.lineCap = g.lineJoin = 'round'
    g.stroke(icon)
    g.restore()
    // value and name
    g.fillStyle = value == null ? '#9a9a9a' : value < 0 ? '#ff6b61' : '#ffffff'
    g.font = "700 84px 'Inter Variable', Inter, system-ui, sans-serif"
    g.textBaseline = 'alphabetic'
    g.fillText(value == null ? 'n/a' : money(value), 178, 118)
    g.fillStyle = 'rgba(255,255,255,0.75)'
    g.font = "500 40px 'Inter Variable', Inter, system-ui, sans-serif"
    g.fillText(METRIC_INFO[metric].name, 180, 172)
    tex.needsUpdate = true
  }
  return { texture: tex, draw }
}

/** Street name painted on the ground. */
export function streetTexture(text) {
  const [c, g] = canvas(1024, 96)
  g.fillStyle = 'rgba(0,0,0,0.55)'
  g.font = "600 52px 'Inter Variable', Inter, system-ui, sans-serif"
  g.textBaseline = 'middle'
  g.letterSpacing = '8px'
  g.fillText(text.toUpperCase(), 8, 50)
  return toTexture(c, false)
}
