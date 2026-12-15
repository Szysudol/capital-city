// Window textures for the buildings, drawn once on a small canvas (no image
// files to download). One "tile" = 3 columns x 4 floors of windows; it repeats
// up the building as it grows.

import * as THREE from 'three'

const W = 96, H = 128, COLS = 3, FLOORS = 4

function makeTexture(draw) {
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  draw(canvas.getContext('2d'))
  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

function eachWindow(fn) {
  const cw = W / COLS, fh = H / FLOORS
  for (let r = 0; r < FLOORS; r++)
    for (let c = 0; c < COLS; c++) fn(c * cw + cw * 0.22, r * fh + fh * 0.25, cw * 0.56, fh * 0.5, r * COLS + c)
}

// A fixed pattern of lit windows (same on every visit).
const LIT = [1, 0, 1, 1, 1, 0, 0, 1, 1, 1, 0, 1]

/** Facade: light walls with darker glass. Multiplied by each building's color. */
export const facade = makeTexture((g) => {
  g.fillStyle = '#ffffff'
  g.fillRect(0, 0, W, H)
  g.fillStyle = '#9da2ad'
  eachWindow((x, y, w, h) => g.fillRect(x, y, w, h))
})

/** Glow: only the lit windows, used as the emissive (self-lit) map. */
export const glow = makeTexture((g) => {
  g.fillStyle = '#000000'
  g.fillRect(0, 0, W, H)
  g.fillStyle = '#ffffff'
  eachWindow((x, y, w, h, i) => LIT[i] && g.fillRect(x, y, w, h))
})
