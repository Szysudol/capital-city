// The labels above the towers: the amount and what it is, in plain words.
//
// They are ordinary web elements laid over the 3D city, so the text is always
// sharp and the same readable size however far the camera is. Each frame,
// LabelTracker works out where each tower's roof is on screen, puts its label
// just above it on a thin stem, and nudges labels upwards where they would
// cover one another, so every one can be read without moving the camera.

import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { live } from './layout'
import { METRIC_INFO, STREETS } from '../theme'
import { money } from '../lib/format'
import { useCompanyYear, useStore, value } from '../store'

const METRICS = STREETS.flatMap((s) => s.metrics)
const STEM = 10, GAP = 4

/** Inside the 3D scene: moves the labels to follow the towers. */
export function LabelTracker({ portrait }) {
  const v = useMemo(() => new THREE.Vector3(), [])
  const push = useMemo(() => ({}), []) // how far each label is currently nudged up (eased, so it glides)
  const edge = useMemo(() => ({ top: 0, frame: 0 }), [])
  useFrame(({ camera, size }, dt) => {
    // keep labels below the title and company buttons (checked twice a second)
    if (edge.frame++ % 30 === 0) edge.top = (document.querySelector('.topbar')?.getBoundingClientRect().bottom ?? 0) + 6
    const items = []
    for (const m of METRICS) {
      const el = document.getElementById(`tl-${m}`)
      const b = live[m]
      if (!el || !b) continue
      v.set(b.x, b.top ?? b.h, b.z)
      if (portrait) v.set(-b.z, v.y, b.x) // the city is turned on tall screens
      v.project(camera)
      if (v.z > 1) { el.style.visibility = 'hidden'; continue }
      items.push({ m, el, ax: ((v.x + 1) / 2) * size.width, ay: ((1 - v.y) / 2) * size.height, w: el.offsetWidth, h: el.offsetHeight, depth: v.z })
    }
    // Place labels from the bottom of the screen upwards. If one would cover a
    // label already placed, lift it just above that one.
    items.sort((a, b) => b.ay - a.ay)
    const placed = []
    items.forEach((it, rank) => {
      let x = it.ax - it.w / 2
      const natural = it.ay - STEM - it.h
      let y = natural
      const hits = (p) => x < p.x + p.w + GAP && x + it.w + GAP > p.x && y < p.y + p.h + GAP && y + it.h + GAP > p.y
      for (let moved = true, guard = 0; moved && guard < 30; guard++) {
        moved = false
        for (const p of placed) if (hits(p)) { y = p.y - it.h - GAP; moved = true }
      }
      // Out of room at the top: stay below the title and step sideways instead.
      if (y < edge.top) {
        y = edge.top
        for (let moved = true, guard = 0; moved && guard < 30; guard++) {
          moved = false
          for (const p of placed) {
            if (!hits(p)) continue
            const right = p.x + p.w + GAP, left = p.x - it.w - GAP
            x = Math.abs(right - (it.ax - it.w / 2)) < Math.abs(left - (it.ax - it.w / 2)) ? right : left
            moved = true
          }
        }
      }
      placed.push({ x, y, w: it.w, h: it.h })
      push[it.m] = THREE.MathUtils.damp(push[it.m] ?? natural - y, natural - y, 10, dt)
      const top = natural - push[it.m]
      it.el.style.visibility = 'visible'
      it.el.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(top)}px, 0)`
      it.el.style.setProperty('--stem', `${Math.max(it.ay - top - it.h, 0)}px`)
      it.el.style.zIndex = String(100 - rank)
    })
  })
  return null
}

/** Over the 3D scene: the labels themselves. Tapping one opens that tower's explanation. */
export function TowerLabels() {
  const { year } = useCompanyYear()
  const selected = useStore((s) => s.selected)
  const select = useStore((s) => s.select)
  const traveling = useStore((s) => s.traveling)
  return (
    <div className={`tower-labels ${traveling ? 'is-away' : ''}`}>
      {METRICS.map((m) => {
        const v = value(year, m)
        const state = selected === m ? 'is-on' : selected ? 'is-dim' : ''
        return (
          <button key={m} id={`tl-${m}`} className={`tower-label ${state} ${v < 0 ? 'neg' : ''}`} onClick={() => select(selected === m ? null : m)}>
            <span className="tl-value"><i className="coin" aria-hidden="true">$</i>{v == null ? 'n/a' : money(v)}</span>
            <span className="tl-name">{METRIC_INFO[m].plain}</span>
          </button>
        )
      })}
    </div>
  )
}
