// Text labels floating over the 3D city. They are ordinary HTML (crisp text,
// easy to style) laid over the canvas. Each frame, the 3D scene works out where
// each building's roof is on screen and moves its label there.

import * as THREE from 'three'
import { METRIC_INFO, STREETS } from '../theme'
import { money } from '../lib/format'
import { useCompanyYear, useStore, value } from '../store'

const elements = new Map() // label key -> its HTML element
const register = (key) => (el) => (el ? elements.set(key, el) : elements.delete(key))
const point = new THREE.Vector3()

/** Called from the 3D scene every frame: put label `key` at (0, y, 0) of `object`. */
export function placeLabel(key, object, y, camera, size) {
  const el = elements.get(key)
  if (!el || !object) return
  point.set(0, y, 0)
  object.localToWorld(point).project(camera)
  if (point.z > 1) { el.style.visibility = 'hidden'; return } // behind the camera
  const x = (point.x * 0.5 + 0.5) * size.width
  const yy = (-point.y * 0.5 + 0.5) * size.height
  el.style.transform = `translate(${x}px, ${yy}px) translate(-50%, -50%)`
  el.style.visibility = 'visible'
}

/** The HTML layer itself (rendered on top of the canvas). */
export function LabelLayer() {
  const { year } = useCompanyYear()
  const selected = useStore((s) => s.selected)

  return (
    <div className="labels" aria-hidden="true">
      {STREETS.map((s) => (
        <div key={s.id} ref={register(`street-${s.id}`)} className="label street-name">{s.title}</div>
      ))}
      {STREETS.flatMap((s) => s.metrics).map((m) => {
        const v = value(year, m)
        const state = selected === m ? 'is-selected' : selected ? 'is-dim' : ''
        return (
          <div key={m} ref={register(m)} className={`label tag ${state}`}>
            <b>{v == null ? 'n/a' : money(v)}</b>
            <span>{METRIC_INFO[m].name}</span>
          </div>
        )
      })}
    </div>
  )
}
