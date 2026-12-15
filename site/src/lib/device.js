import { useEffect, useState } from 'react'

/** True when the visitor has asked their device to reduce motion. Updates live, so the site opens as soon as they turn it off. */
export function useReducedMotion() {
  const query = '(prefers-reduced-motion: reduce)'
  const [reduce, setReduce] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const mq = window.matchMedia(query)
    const onChange = () => setReduce(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])
  return reduce
}

/**
 * 'high' for laptops/desktops and strong phones, 'low' for phones and weaker
 * devices. 'low' turns off shadows, window textures and the ground grid, and
 * renders at a lower resolution. The 3D scene also drops resolution on its own
 * if the frame rate falls.
 */
export function qualityTier() {
  const smallScreen = Math.min(window.screen.width, window.screen.height) < 600
  const cores = navigator.hardwareConcurrency || 4
  const memory = navigator.deviceMemory || 4 // GB, Chrome only
  return smallScreen || cores <= 4 || memory <= 4 ? 'low' : 'high'
}

export function hasWebGL() {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}
