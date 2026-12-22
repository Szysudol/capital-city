// Phones: keeps the flags from covering each other. On a tall screen the towers
// stand close together, so along each row the flags fly to the left and to the
// right of their poles in turn, and where two would still overlap (as seen from
// where the camera starts out) the one behind gets a taller pole.

import { STREETS } from '../theme'
import { HOME_DIR, facingFor, lot } from './layout'
import { FLAG_H, FLAG_W, POLE } from './Flag'

const GAP = 0.05
const DIST = 34 // roughly how far away the camera starts out
const AIM = 3   // and the height it looks at

// The starting camera's directions, in the city's own (turned) space
const [hx, hy, hz] = HOME_DIR.portrait
const turn = facingFor(true), tilt = Math.atan2(hy, Math.hypot(hx, hz))
const flat = Math.cos(tilt)
const right = [Math.cos(turn), 0, -Math.sin(turn)]
const up = [-Math.sin(turn) * Math.sin(tilt), flat, -Math.cos(turn) * Math.sin(tilt)]
const toCamera = [Math.sin(turn) * flat, Math.sin(tilt), Math.cos(turn) * flat]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]

/** Where a point lands on the starting picture: [across, up]. */
function onScreen(x, y, z) {
  const p = [x, y - AIM, z]
  const k = DIST / (DIST - dot(p, toCamera))
  return [dot(p, right) * k, dot(p, up) * k]
}

/** Which side of its pole a flag flies: true for the left. */
export const fliesLeft = (metric) => STREETS.some((s, row) => (s.metrics.indexOf(metric) + row) % 2 === 0 && s.metrics.includes(metric))

/** poles: { metric: { top: roof height, dx: how far off its lot's middle, size: the flag's size } }.
 *  Returns { metric: extra pole height }. */
export function poleRises(poles) {
  const flags = Object.entries(poles).map(([metric, { top, dx, size }]) => {
    const [x, z] = lot(metric)
    const [px, py] = onScreen(x + dx, top, z)
    const w = FLAG_W * size, h = FLAG_H * size * flat
    return { metric, left: fliesLeft(metric) ? px - w : px, w, h, y: py, low: py + (POLE - FLAG_H) * size * flat }
  })
  flags.sort((a, b) => a.y - b.y) // from the bottom of the picture up
  const placed = [], rises = {}
  for (const f of flags) {
    let low = f.low
    for (let tries = 0; tries < 20; tries++) {
      const hit = placed.find((p) => f.left < p.left + p.w + GAP && f.left + f.w > p.left - GAP && low < p.low + p.h + GAP && low + f.h > p.low - GAP)
      if (!hit) break
      low = hit.low + hit.h + GAP + 0.01
    }
    placed.push({ ...f, low })
    rises[f.metric] = (low - f.low) / flat
  }
  return rises
}
