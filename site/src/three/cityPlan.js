// The map of the city around the money towers: where the roads, the green belt,
// the coast, the train line and the outer blocks are. Every part of the
// surroundings reads its positions from here, so they all line up.
//
// Units: one tower lot is about 1.2 across. The money towers stand in the
// central block; x runs along the rows, z across them. The sea lies beyond
// the city on two sides (x < COAST_X and z < COAST_Z): a city on a point.

import { useLayoutEffect } from 'react'
import * as THREE from 'three'
import { seeded } from './textures'
import { DISTRICTS } from '../theme'

// Central block and the ring road around it
export const BX = 7.2, BZ = 3.4       // half-size of the central block (the towers stand on a low hill inside it)
export const RW = 1.3                 // ring road width
export const AVE = 0.55               // half-width of the avenue between the two rows
export const OUTER = BX + RW, OUTERZ = BZ + RW
export const WALK = 0.7               // the sidewalk on the far side of the ring road

// The green belt (a park ring) around the central block
export const GREEN_X = 11, GREEN_Z = 6.4

// The coast
export const COAST_X = -18, COAST_Z = -13.6, COAST_R = 5 // shoreline and how round its corner is
export const SAND = 1.4, BOARDWALK = 0.8
export const LAND_X = COAST_X + SAND + BOARDWALK          // where the streets begin
export const LAND_Z = COAST_Z + SAND + BOARDWALK
export const PIER_X = -1.5                                 // the pier with the big wheel

// The outer blocks: a grid of streets
export const STEP = 4.6, BLOCK = 3.6, STREET = STEP - BLOCK
export const EDGE = 40 // how far inland the streets run

// The elevated train loop runs above the streets around the green belt
export const RAIL = { hx: 11.5, hz: 6.9, r: 1.3, y: 0.58 }
export const STATION_X = 4

export const box = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0)

/**
 * A path through a list of [x, z] points. path.at(s, out) fills out.x, out.z
 * and out.h (the heading, ready for rotation.y) at distance s along it.
 */
export function makePath(points, closed = false) {
  const pts = closed ? [...points, points[0]] : points
  const cum = [0]
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
  const length = cum.at(-1)
  return {
    length,
    closed,
    points: pts,
    at(s, out) {
      s = closed ? ((s % length) + length) % length : Math.min(Math.max(s, 0), length)
      let lo = 0, hi = cum.length - 1
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1
        if (cum[mid] <= s) lo = mid
        else hi = mid
      }
      const a = pts[lo], b = pts[hi]
      const u = (s - cum[lo]) / (cum[hi] - cum[lo] || 1)
      out.x = a[0] + (b[0] - a[0]) * u
      out.z = a[1] + (b[1] - a[1]) * u
      out.h = Math.atan2(-(b[1] - a[1]), b[0] - a[0])
      return out
    },
  }
}

/** Points around a rectangle with rounded corners (clockwise seen from above, starting on the +z side heading +x). */
export function roundedRect(hx, hz, r, seg = 6) {
  const corners = [[hx - r, hz - r, Math.PI / 2], [hx - r, -hz + r, 0], [-hx + r, -hz + r, -Math.PI / 2], [-hx + r, hz - r, -Math.PI]]
  const pts = []
  for (const [cx, cz, a0] of corners) {
    for (let k = 0; k <= seg; k++) {
      const a = a0 - (Math.PI / 2) * (k / seg)
      pts.push([cx + r * Math.cos(a), cz + r * Math.sin(a)])
    }
  }
  return pts
}

/**
 * The coastline moved d inland (d < 0 = out to sea), as points from the far
 * end of the west shore, round the corner, to the far end of the south shore.
 */
export function coastLine(d, far = EDGE, seg = 12) {
  const R = COAST_R, rho = Math.max(R - d, 0.01)
  const cx = COAST_X + R, cz = COAST_Z + R
  const pts = [[COAST_X + d, far]]
  for (let k = 0; k <= seg; k++) {
    const a = Math.PI + (Math.PI / 2) * (k / seg)
    pts.push([cx + rho * Math.cos(a), cz + rho * Math.sin(a)])
  }
  pts.push([far, COAST_Z + d])
  return pts
}

/** The land as a flat shape, its edge d inland of the shoreline. Lies flat once rotated -90° about x. */
export function landGeometry(d, far = 600) {
  const pts = coastLine(d, far)
  pts.push([far, far])
  const shape = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)))
  return new THREE.ShapeGeometry(shape, 12)
}

/** Is (x, z) on land, at least m inside the street edge? */
export function onLand(x, z, m = 0) {
  const lx = LAND_X + m, lz = LAND_Z + m
  if (x < lx || z < lz) return false
  const cx = COAST_X + COAST_R, cz = COAST_Z + COAST_R
  if (x < cx && z < cz) return Math.hypot(x - cx, z - cz) <= COAST_R - (lx - COAST_X)
  return true
}

/**
 * A flat strip that follows a line of points, from w0 to w1 to its left
 * (for the coastline: positive = out to sea). v runs 0 → 1 across it.
 */
export function ribbonGeometry(points, w0, w1, y = 0) {
  const pos = [], uv = [], index = []
  let along = 0
  points.forEach((p, i) => {
    const a = points[Math.max(i - 1, 0)], b = points[Math.min(i + 1, points.length - 1)]
    let tx = b[0] - a[0], tz = b[1] - a[1]
    const l = Math.hypot(tx, tz) || 1
    tx /= l; tz /= l
    const nx = tz, nz = -tx // left-hand side when walking along the points
    if (i > 0) along += Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1])
    pos.push(p[0] + nx * w0, y, p[1] + nz * w0, p[0] + nx * w1, y, p[1] + nz * w1)
    uv.push(along, 0, along, 1)
    if (i > 0) {
      const k = i * 2
      index.push(k - 2, k - 1, k, k - 1, k + 1, k)
    }
  })
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  g.computeVertexNormals()
  // make sure it faces up whichever way the points run
  if (g.attributes.normal.getY(0) < 0) { index.reverse(); g.setIndex(index); g.computeVertexNormals() }
  return g
}

/** Equally spaced spots along a line of points. */
export function spotsAlong(points, spacing, offset = 0) {
  const path = makePath(points)
  const out = [], p = {}
  for (let s = offset; s <= path.length; s += spacing) {
    path.at(s, p)
    out.push([p.x, p.z, p.h])
  }
  return out
}

// The island: the street grid runs from the coast to here.
export const X_END = 104, Z_END = 92

// Each district's money towers stand in the middle of its own green belt.
export const CENTERS = DISTRICTS.map((d) => d.center)

/**
 * Areas kept clear of ordinary blocks for each district's landmarks:
 * [x0, z0, x1, z1].
 */
export const ZONES = {
  harbour: [64, -11.6, 92.6, -7.0],     // Foundry Row: cranes and containers on the quay
  fabs: [64, 7.0, 92.6, 16.4],          // Foundry Row: chip factories and cooling towers
  datacenters: [-11.6, 71.4, 11.6, 80.6], // Cloud Heights
  lake: [11.6, 53.8, 25.4, 75.2],       // Cloud Heights
  solar: [64, 71.4, 92.6, 85],          // Launch Point
  stadium: [52.6, 57.4, 66.6, 71.6],    // Launch Point
  turbines: [92.6, 48.2, 104, 81],      // Launch Point
  rocket: [66, 46, 90.4, 57.4],         // Launch Point
}
const zoneList = Object.values(ZONES)

/**
 * A landmark area's own ground: the area, pulled back from any street that runs
 * along its edge (the areas' edges were drawn on the street grid's centre lines,
 * so without this their grass or paving would cover half a lane).
 */
export function groundOf([x0, z0, x1, z1]) {
  const back = (e, low) => {
    const g = (Math.round(e / STEP - 0.5) + 0.5) * STEP // the nearest street line
    if (low && g <= e && g + STREET / 2 > e - 0.05) return g + STREET / 2 + 0.06
    if (!low && g >= e && g - STREET / 2 < e + 0.05) return g - STREET / 2 - 0.06
    return e
  }
  return [back(x0, true), back(z0, true), back(x1, false), back(z1, false)]
}

/** Is this rectangle (centre, half-sizes) clear of every district's belt and every landmark area? */
function clear(x, z, hx, hz) {
  for (const [cx, cz] of CENTERS) if (Math.abs(x - cx) - hx < GREEN_X && Math.abs(z - cz) - hz < GREEN_Z) return false
  for (const [x0, z0, x1, z1] of zoneList) if (x + hx > x0 && x - hx < x1 && z + hz > z0 && z - hz < z1) return false
  return true
}

/** The parts of [a, b] left after taking away the blocked stretches. */
function spans(a, b, blocked) {
  const out = []
  let start = a
  for (const [p, q] of blocked.sort((m, n) => m[0] - n[0])) {
    if (q <= start || p >= b) continue
    if (p > start) out.push([start, p])
    start = Math.max(start, q)
  }
  if (start < b) out.push([start, b])
  return out.filter(([p, q]) => q - p > 1.5)
}

/** Every street between the outer blocks, as straight pieces: { x, z, len, alongX }. */
const streetCache = []
export function streetSegments() {
  if (streetCache.length) return streetCache
  const list = streetCache
  for (let k = -4; k <= 23; k++) {
    const c = (k + 0.5) * STEP
    // streets running along z (at x = c)
    if (c > LAND_X + STREET / 2 && c < X_END) {
      const blocked = []
      for (const [cx, cz] of CENTERS) if (Math.abs(c - cx) < GREEN_X) blocked.push([cz - GREEN_Z, cz + GREEN_Z])
      for (const [x0, z0, x1, z1] of zoneList) if (c > x0 && c < x1) blocked.push([z0, z1])
      for (const [a, b] of spans(LAND_Z, Z_END, blocked)) list.push({ x: c, z: (a + b) / 2, len: b - a, alongX: false })
    }
    // streets running along x (at z = c)
    if (c > LAND_Z + STREET / 2 && c < Z_END) {
      const blocked = []
      for (const [cx, cz] of CENTERS) if (Math.abs(c - cz) < GREEN_Z) blocked.push([cx - GREEN_X, cx + GREEN_X])
      for (const [x0, z0, x1, z1] of zoneList) if (c > z0 && c < z1) blocked.push([x0, x1])
      for (const [a, b] of spans(LAND_X, X_END, blocked)) list.push({ x: (a + b) / 2, z: c, len: b - a, alongX: true })
    }
  }
  return list
}

// Facade colours for the ordinary buildings: brick, terracotta, sandstone,
// concrete, cream, slate and dark glass.
const FACADES = ['#b0614a', '#9c5440', '#c4865a', '#d2b98f', '#a8a39b', '#8f97a0', '#e2d7c3', '#6f7c88', '#4b5866', '#c9b28a']

/**
 * The ordinary blocks across the island: which are parks, the buildings on
 * the rest, and their trees. Same every visit. On low-power devices only the
 * blocks near the district you are in are kept.
 */
const farCache = new Map()
const PALE = new THREE.Color('#ece8e0')

export function farLayout(low, near = [0, 0]) {
  const key = `${low}${near}`
  const centers = typeof near[0] === 'number' ? [near] : near // one district's centre, or several
  if (farCache.has(key)) return farCache.get(key)
  const rand = seeded(33)
  const blocks = [], buildings = [], trees = []
  const parks = new Set(['-2,-2', '3,2', '-3,2', '4,-2', '0,3', '-1,5', '6,0', '2,-2', '6,4'])
  for (let gx = -3; gx <= 22; gx++) for (let gz = -2; gz <= 19; gz++) {
    const cx = gx * STEP, cz = gz * STEP, h = BLOCK / 2
    if (cx + h > X_END || cz + h > Z_END) continue
    if (!clear(cx, cz, h, h)) continue
    if (![[-h, -h], [h, -h], [-h, h], [h, h]].every(([dx, dz]) => onLand(cx + dx, cz + dz, 0.1))) continue
    const r1 = rand(), r2 = rand() // drawn for every block, so the city is the same whichever blocks are kept
    if (!centers.some(([x, z]) => Math.hypot(cx - x, cz - z) <= (low ? 48 : 56))) continue // the rest is lost in the haze
    const park = parks.has(`${gx},${gz}`) || r1 < 0.07
    blocks.push({ x: cx, z: cz, park })
    const local = seeded(1000 + gx * 97 + gz * 13 + Math.floor(r2 * 50))
    if (park) {
      for (let i = 0; i < 12; i++) {
        const tx = cx + (local() - 0.5) * 3.1, tz = cz + (local() - 0.5) * 3.1
        if (Math.abs(tx - cx) < 0.25 || Math.abs(tz - cz) < 0.25) continue // keep the paths clear
        trees.push({ x: tx, z: tz, kind: local() < 0.3 ? 'conifer' : 'broadleaf', s: 1.2 + local() * 0.5 })
      }
      continue
    }
    // four plots per block; most get a building, a few are leafy courtyards
    for (const [qx, qz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const px = cx + qx * 0.88, pz = cz + qz * 0.88
      if (local() < 0.14) {
        trees.push({ x: px, z: pz, kind: 'broadleaf', s: 1.1 + local() * 0.4 })
        continue
      }
      const w = 1.0 + local() * 0.6, d = 1.0 + local() * 0.6
      const height = (0.3 + local() * 0.7) * (local() < 0.12 ? 1.6 : 1)
      const color = FACADES[Math.floor(local() * FACADES.length)]
      const tone = 0.92 + local() * 0.14
      buildings.push({
        x: px + (local() - 0.5) * (1.7 - w) * 0.6, z: pz + (local() - 0.5) * (1.7 - d) * 0.6, w, d, h: height,
        color: new THREE.Color(color).multiplyScalar(tone).lerp(PALE, 0.45).getStyle(), // softened, so the towers stand out
        roof: local() < 0.2 && height < 0.8 ? 'tank' : local() < 0.7 ? 'units' : 'none',
      })
    }
    // street trees along the block edges
    for (let t = -1.5; t <= 1.5; t += 1.0) {
      trees.push({ x: cx + t, z: cz - h - 0.08, kind: 'broadleaf', s: 0.8, street: true })
      trees.push({ x: cx + t, z: cz + h + 0.08, kind: 'broadleaf', s: 0.8, street: true })
    }
  }
  const result = { blocks, buildings, trees }
  farCache.set(key, result)
  return result
}

/**
 * Instanced helper: places every copy once, after the mesh exists.
 * Each item: { p: [x, y, z], r?: [x, y, z] or a y-turn number, s?: number or [x, y, z], color? }
 */
export function useInstances(ref, items) {
  useLayoutEffect(() => {
    const m = ref.current
    if (!m) return
    const d = new THREE.Object3D(), c = new THREE.Color()
    items.forEach((it, i) => {
      d.position.set(...it.p)
      if (Array.isArray(it.r)) d.rotation.set(...it.r)
      else d.rotation.set(0, it.r ?? 0, 0)
      if (Array.isArray(it.s)) d.scale.set(...it.s)
      else d.scale.setScalar(it.s ?? 1)
      d.updateMatrix()
      m.setMatrixAt(i, d.matrix)
      if (it.color) m.setColorAt(i, c.set(it.color))
    })
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
    m.computeBoundingSphere()
  }, [ref, items])
}
