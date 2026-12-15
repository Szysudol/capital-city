import { useEffect, useRef, useState } from 'react'
import { money } from './format'

/** A dollar amount that rolls smoothly to its new value, like an odometer. */
export default function Rolling({ value, duration = 700 }) {
  const [shown, setShown] = useState(value)
  const from = useRef(value)
  useEffect(() => {
    if (value == null || from.current == null || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      from.current = value
      setShown(value)
      return
    }
    const start = performance.now(), a = from.current, b = value
    let id
    const tick = (now) => {
      const t = Math.min((now - start) / duration, 1)
      const e = 1 - Math.pow(1 - t, 3)
      const v = a + (b - a) * e
      from.current = v
      setShown(v)
      if (t < 1) id = requestAnimationFrame(tick)
    }
    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  }, [value, duration])
  return <span className="rolling">{money(shown)}</span>
}
