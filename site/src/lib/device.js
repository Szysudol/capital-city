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
 * devices, 'minimal' when the browser has no graphics chip to use. 'low' turns off shadows, window textures and the ground grid (but keeps
 * the screen's sharpness, so the flags can be read). The 3D scene drops resolution
 * a little on its own if the frame rate falls.
 */
export function qualityTier() {
  if (softwareGraphics()) return 'minimal' // no graphics chip in use: the lightest settings from the start
  const smallScreen = isPhone()
  const cores = navigator.hardwareConcurrency || 4
  const memory = navigator.deviceMemory || 4 // GB, Chrome only
  return smallScreen || cores <= 4 || memory <= 4 ? 'low' : 'high'
}

/** A phone-sized screen (its shorter side under 600 points). */
export function isPhone() {
  return Math.min(window.screen.width, window.screen.height) < 600
}

/**
 * True when the browser draws 3D in software instead of on a graphics chip (hardware acceleration
 * switched off, or a blocked driver). That runs at a few frames a second at best, so the city
 * starts with everything optional switched off.
 */
export function softwareGraphics() {
  try {
    const gl = document.createElement('canvas').getContext('webgl')
    const info = gl?.getExtension('WEBGL_debug_renderer_info')
    const name = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : ''
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(name)
  } catch {
    return false
  }
}

export function hasWebGL() {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}
