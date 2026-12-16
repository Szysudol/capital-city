// Textures for the city, drawn on canvases in the browser (no image files to
// download): the glass curtain walls of the towers, their stone lobbies, the
// gold coin emblem, the roads, the sea's ripples, sand, boards and signs.

import * as THREE from 'three'

const FONT = "'Josefin Sans Variable', 'Josefin Sans', system-ui, sans-serif"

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
  const result = { map: toTexture(c), orm: toTexture(o, { color: false }), lit: litWindows(S, fh, pw, band, mull) }
  wallCache.set(key, result)
  return result
}

/** Night: which office windows have their lights on (black where they are dark), on the same grid as the curtain wall. */
let litCache = null
function litWindows(S, fh, pw, band, mull) {
  if (litCache) return litCache
  const [c, g] = canvas(S, S)
  g.fillStyle = '#000000'
  g.fillRect(0, 0, S, S)
  const rand = seeded(29)
  for (let f = 0; f < FLOORS_PER_TILE; f++) {
    for (let p = 0; p < PANELS_PER_TILE; p++) {
      if (rand() > 0.55) continue // about half the offices are still working late
      const x = p * pw + mull / 2, y = f * fh + mull / 2
      const v = 0.55 + rand() * 0.45
      g.fillStyle = rand() < 0.25 ? `rgb(${Math.round(200 * v)}, ${Math.round(225 * v)}, ${Math.round(255 * v)})` : `rgb(${Math.round(255 * v)}, ${Math.round(214 * v)}, ${Math.round(150 * v)})`
      g.fillRect(x, y, pw - mull, fh - band - mull)
    }
  }
  litCache = toTexture(c)
  return litCache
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
  // a gold $ emblem over the entrance: every tower is a pile of money
  g.fillStyle = '#d9d2c5'
  g.fillRect(104, 14, 48, 50)
  drawCoin(g, 128, 38, 19)
  const tex = toTexture(c)
  lobbyCache.set(style.frame, tex)
  return tex
}

/** A gold coin with a dollar sign: the city's "this is money" mark. */
export function drawCoin(g, x, y, r) {
  const grad = g.createLinearGradient(x - r, y - r, x + r, y + r)
  grad.addColorStop(0, '#ffe08a')
  grad.addColorStop(0.5, '#f2b632')
  grad.addColorStop(1, '#c98a12')
  g.fillStyle = grad
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill()
  g.strokeStyle = 'rgba(120, 70, 0, 0.45)'
  g.lineWidth = r * 0.1
  g.beginPath(); g.arc(x, y, r * 0.8, 0, Math.PI * 2); g.stroke()
  g.fillStyle = '#6b4300'
  g.font = `700 ${Math.round(r * 1.25)}px ${FONT}`
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText('$', x, y + r * 0.06)
}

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
export function backgroundFacade(lit = false) {
  const [c, g] = canvas(128, 256)
  if (lit) { // night: the same windows, black where dark and warm where the lights are on
    g.fillStyle = '#000000'
    g.fillRect(0, 0, 128, 256)
    const rand = seeded(5)
    for (let y = 0; y < 16; y++) for (let x = 0; x < 4; x++) {
      if (rand() < 0.4) { g.fillStyle = shade('#ffd28a', 0.6 + rand() * 0.4); g.fillRect(x * 32 + 6, y * 16 + 3, 20, 10) }
    }
    return toTexture(c)
  }
  g.fillStyle = '#ffffff'
  g.fillRect(0, 0, 128, 256)
  const rand = seeded(3)
  for (let y = 0; y < 16; y++) {
    g.fillStyle = 'rgba(0,0,0,0.08)' // a ledge under each floor
    g.fillRect(0, y * 16 + 14, 128, 2)
    for (let x = 0; x < 4; x++) {
      const v = 0.75 + rand() * 0.3
      g.fillStyle = rand() < 0.12 ? shade('#f3d9a6', v) : shade('#56616c', v) // a few windows catch the sun
      g.fillRect(x * 32 + 6, y * 16 + 3, 20, 10)
    }
  }
  return toTexture(c)
}

/**
 * Ripples for the sea: a tiling bump pattern turned into a "normal map" (which
 * way each spot of the surface tilts), so the water catches the sky unevenly.
 */
export function waterNormals() {
  const N = 256
  const [c, g] = canvas(N, N)
  const img = g.createImageData(N, N)
  const rand = seeded(17)
  // a sum of waves that all repeat exactly across the tile
  const waves = Array.from({ length: 14 }, () => ({
    kx: Math.round((rand() - 0.5) * 16), ky: Math.round((rand() - 0.5) * 16), ph: rand() * 6.28, a: 0.4 + rand(),
  })).filter((w) => w.kx || w.ky)
  const height = (x, y) => waves.reduce((sum, w) => sum + w.a * Math.sin(((w.kx * x + w.ky * y) / N) * 6.283 + w.ph), 0)
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = height(x + 1, y) - height(x - 1, y)
    const dy = height(x, y + 1) - height(x, y - 1)
    let nx = -dx * 0.6, ny = -dy * 0.6, nz = 1
    const l = Math.hypot(nx, ny, nz)
    nx /= l; ny /= l; nz /= l
    const i = (y * N + x) * 4
    img.data[i] = (nx * 0.5 + 0.5) * 255
    img.data[i + 1] = (ny * 0.5 + 0.5) * 255
    img.data[i + 2] = (nz * 0.5 + 0.5) * 255
    img.data[i + 3] = 255
  }
  g.putImageData(img, 0, 0)
  return toTexture(c, { color: false })
}

/** Weathered wooden boards, for the boardwalk and the pier (one tile = 1 unit). */
export function planksTexture() {
  const [c, g] = canvas(256, 256)
  const rand = seeded(23)
  const boards = 10
  for (let i = 0; i < boards; i++) {
    const v = 0.86 + rand() * 0.22
    g.fillStyle = shade('#a5825c', v)
    g.fillRect(0, (i * 256) / boards, 256, 256 / boards)
    g.fillStyle = 'rgba(40, 25, 10, 0.5)'
    g.fillRect(0, (i * 256) / boards, 256, 2)
    // a joint somewhere along each board
    g.fillRect(Math.floor(rand() * 256), (i * 256) / boards, 2, 256 / boards)
  }
  for (let i = 0; i < 1200; i++) {
    g.fillStyle = `rgba(60, 40, 20, ${0.04 + rand() * 0.06})`
    g.fillRect(rand() * 256, rand() * 256, 6 + rand() * 20, 1)
  }
  return toTexture(c)
}

/** Fine speckled sand. */
export function sandTexture() {
  const [c, g] = canvas(256, 256)
  g.fillStyle = '#e3cf9f'
  g.fillRect(0, 0, 256, 256)
  const rand = seeded(29)
  for (let i = 0; i < 5000; i++) {
    g.fillStyle = rand() < 0.5 ? `rgba(120, 90, 40, ${rand() * 0.12})` : `rgba(255, 250, 235, ${rand() * 0.25})`
    g.fillRect(rand() * 256, rand() * 256, 1 + rand() * 2, 1 + rand() * 2)
  }
  return toTexture(c)
}

/** Fades from solid at one edge (v = 0) to clear at the other, for shallow water and foam. */
export function fadeTexture(power = 1.6) {
  const [c, g] = canvas(4, 64)
  const img = g.createImageData(4, 64)
  for (let y = 0; y < 64; y++) for (let x = 0; x < 4; x++) {
    const i = (y * 4 + x) * 4
    img.data[i] = img.data[i + 1] = img.data[i + 2] = 255 * Math.pow(1 - y / 63, power)
    img.data[i + 3] = 255
  }
  g.putImageData(img, 0, 0)
  const t = toTexture(c, { repeat: false, color: false })
  t.wrapS = THREE.RepeatWrapping
  t.flipY = false // row 0 of the picture = the solid edge (v = 0)
  return t
}

/** The name board on the train station's canopy. */
export function stationSignTexture(name) {
  const [c, g] = canvas(1024, 128)
  g.fillStyle = '#1f5c45'
  g.fillRect(0, 0, 1024, 128)
  g.fillStyle = '#ffffff'
  g.fillRect(0, 0, 1024, 6)
  g.fillRect(0, 122, 1024, 6)
  g.font = `700 70px ${FONT}`
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  if ('letterSpacing' in g) g.letterSpacing = '8px'
  g.fillText(name.toUpperCase(), 512, 68)
  return toTexture(c, { repeat: false })
}
