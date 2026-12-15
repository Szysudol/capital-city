// Textures for the city, drawn on canvases in the browser (no image files to
// download): the glass curtain walls of the towers, their stone lobbies, the
// floating labels above them, the street signs, and the roads.

import * as THREE from 'three'
import { METRIC_INFO } from '../theme'
import { money } from '../lib/format'

const FONT = "'Space Grotesk Variable', 'Space Grotesk', 'Inter Variable', system-ui, sans-serif"

function toTexture(canvas, { repeat = true, color = true } = {}) {
  const tex = new THREE.CanvasTexture(canvas)
  if (repeat) tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  if (color) tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

function canvas(w, h) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return [c, c.getContext('2d')]
}

// A fixed pseudo-random sequence, so the city looks the same on every visit.
export function seeded(seed) {
  let s = seed
  return () => ((s = (s * 16807) % 2147483647) / 2147483647)
}

function shade(hex, f) {
  const c = new THREE.Color(hex)
  c.multiplyScalar(f)
  return `#${c.getHexString()}`
}

// One tile of curtain wall = 8 floors high, 6 panels wide.
export const FLOORS_PER_TILE = 8
export const PANELS_PER_TILE = 6

/**
 * The glass curtain wall for a company: two textures drawn on the same grid.
 *  map - the colours: tinted glass panels (each a touch different, some with
 *        blinds half drawn), frames and the floor bands between storeys
 *  orm - how shiny each part is: the glass is smooth and mirror-like, the
 *        frames are brushed metal (green = roughness, blue = metalness)
 */
const wallCache = new Map()
export function curtainWall(style) {
  const key = style.glass + style.frame
  if (wallCache.has(key)) return wallCache.get(key)
  const S = 512, fh = S / FLOORS_PER_TILE, pw = S / PANELS_PER_TILE
  const [c, g] = canvas(S, S)
  const [o, og] = canvas(S, S)
  const rand = seeded(11)

  g.fillStyle = style.frame
  g.fillRect(0, 0, S, S)
  og.fillStyle = 'rgb(255, 140, 150)' // frames: rough-ish metal
  og.fillRect(0, 0, S, S)

  const band = fh * 0.2, mull = 5
  for (let f = 0; f < FLOORS_PER_TILE; f++) {
    for (let p = 0; p < PANELS_PER_TILE; p++) {
      const x = p * pw + mull / 2, y = f * fh + mull / 2
      const w = pw - mull, h = fh - band - mull
      // glass: slightly lighter at the top of each pane, a little variation pane to pane
      const v = 0.95 + rand() * 0.1
      const grad = g.createLinearGradient(0, y, 0, y + h)
      grad.addColorStop(0, shade(style.glass, v * 1.18))
      grad.addColorStop(1, shade(style.glass, v * 0.86))
      g.fillStyle = grad
      g.fillRect(x, y, w, h)
      // some offices have their blinds partly down
      if (rand() < 0.2) {
        g.fillStyle = 'rgba(230, 222, 205, 0.16)'
        g.fillRect(x, y, w, h * (0.25 + rand() * 0.4))
      }
      og.fillStyle = `rgb(255, ${Math.round(8 + rand() * 14)}, 70)` // glass: very smooth, mirror-like at an angle
      og.fillRect(x, y, w, h)
    }
    // spandrel: the opaque band hiding each floor slab
    g.fillStyle = shade(style.frame, 0.82)
    g.fillRect(0, f * fh + fh - band, S, band - mull / 2)
  }
  const result = { map: toTexture(c), orm: toTexture(o, { color: false }) }
  wallCache.set(key, result)
  return result
}

/** The tower's base: a stone podium with a tall glass lobby. */
const lobbyCache = new Map()
export function lobbyTexture(style) {
  if (lobbyCache.has(style.frame)) return lobbyCache.get(style.frame)
  const [c, g] = canvas(256, 64)
  g.fillStyle = '#d9d2c5'
  g.fillRect(0, 0, 256, 64)
  for (let i = 0; i < 8; i++) {
    const grad = g.createLinearGradient(0, 14, 0, 60)
    grad.addColorStop(0, '#5b5246')
    grad.addColorStop(1, '#2d2822')
    g.fillStyle = grad
    g.fillRect(i * 32 + 4, 16, 24, 48)
    g.fillStyle = 'rgba(255, 214, 150, 0.35)' // warm lights inside the lobby
    g.fillRect(i * 32 + 6, 20, 20, 8)
  }
  g.fillStyle = shade(style.frame, 0.9)
  g.fillRect(0, 10, 256, 4)
  const tex = toTexture(c)
  lobbyCache.set(style.frame, tex)
  return tex
}

/**
 * The floating label above a building: icon, value, a plain-English name and
 * the finance term. Dark text with a soft white halo, so it reads against
 * anything. Returns { texture, draw(value) }.
 */
export function labelTexture(metric) {
  const W = 1024, H = 420
  const [c, g] = canvas(W, H)
  const tex = toTexture(c, { repeat: false })
  const info = METRIC_INFO[metric]
  const icon = new Path2D(info.icon)

  function halo(text, x, y, width) {
    g.lineJoin = 'round'
    g.strokeStyle = 'rgba(255, 255, 255, 0.92)'
    g.lineWidth = width
    g.strokeText(text, x, y)
    g.fillText(text, x, y)
  }

  function draw(value) {
    g.clearRect(0, 0, W, H)
    g.textAlign = 'center'
    g.textBaseline = 'alphabetic'
    const valueText = value == null ? 'n/a' : money(value)
    g.font = `700 150px ${FONT}`
    const vw = g.measureText(valueText).width
    // icon in a white disc, to the left of the value
    const ix = W / 2 - vw / 2 - 38, iy = 128
    g.fillStyle = 'rgba(255, 255, 255, 0.95)'
    g.beginPath(); g.arc(ix, iy - 46, 58, 0, Math.PI * 2); g.fill()
    g.save()
    g.translate(ix - 36, iy - 82)
    g.scale(3, 3)
    g.strokeStyle = '#111'
    g.lineWidth = 2
    g.lineCap = g.lineJoin = 'round'
    g.stroke(icon)
    g.restore()
    g.fillStyle = value == null ? '#8a8a85' : value < 0 ? '#c62a22' : '#111111'
    halo(valueText, W / 2 + 40, 175, 22)
    g.fillStyle = '#1b1b1b'
    g.font = `600 76px ${FONT}`
    halo(info.plain, W / 2, 278, 18)
    g.fillStyle = '#5c5c57'
    g.font = `600 50px ${FONT}`
    if ('letterSpacing' in g) g.letterSpacing = '6px'
    halo(info.name.toUpperCase(), W / 2, 356, 14)
    if ('letterSpacing' in g) g.letterSpacing = '0px'
    tex.needsUpdate = true
  }
  return { texture: tex, draw }
}

/** The face of a street's stone sign: title and a short explanation. */
export function streetSignTexture(title, subtitle, accent) {
  const [c, g] = canvas(2048, 400)
  g.fillStyle = '#ebe5d9'
  g.fillRect(0, 0, 2048, 400)
  g.fillStyle = 'rgba(0,0,0,0.035)' // faint stone grain
  const rand = seeded(5)
  for (let i = 0; i < 900; i++) g.fillRect(rand() * 2048, rand() * 400, 2 + rand() * 6, 1 + rand() * 2)
  g.fillStyle = accent
  g.fillRect(90, 96, 14, 210)
  g.fillStyle = '#1a1a1a'
  g.font = `700 150px ${FONT}`
  g.textBaseline = 'alphabetic'
  if ('letterSpacing' in g) g.letterSpacing = '4px'
  g.fillText(title.toUpperCase(), 150, 218)
  if ('letterSpacing' in g) g.letterSpacing = '0px'
  g.fillStyle = '#5a554c'
  g.font = `500 70px ${FONT}`
  g.fillText(subtitle, 154, 306)
  return toTexture(c, { repeat: false })
}

/** Asphalt with a dashed centre line (tiles along the road). */
export function roadTexture() {
  const [c, g] = canvas(256, 256)
  g.fillStyle = '#5d5b58'
  g.fillRect(0, 0, 256, 256)
  const rand = seeded(9)
  for (let i = 0; i < 1400; i++) {
    g.fillStyle = `rgba(${rand() < 0.5 ? '0,0,0' : '255,255,255'},${0.03 + rand() * 0.05})`
    g.fillRect(rand() * 256, rand() * 256, 2, 2)
  }
  g.fillStyle = '#e8e0c8'
  g.fillRect(124, 0, 8, 120) // dashed centre line, runs along v
  return toTexture(c)
}

/** Plain office facade for the buildings in the distance. */
export function backgroundFacade() {
  const [c, g] = canvas(128, 256)
  g.fillStyle = '#cfc9bf'
  g.fillRect(0, 0, 128, 256)
  const rand = seeded(3)
  for (let y = 0; y < 16; y++) for (let x = 0; x < 4; x++) {
    const v = 0.85 + rand() * 0.25
    g.fillStyle = shade('#7f8b96', v)
    g.fillRect(x * 32 + 5, y * 16 + 3, 22, 10)
  }
  return toTexture(c)
}
