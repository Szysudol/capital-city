// The time machine: a scrubber across every available year, plus play/pause.
// The list of years comes from data/index.json, so it grows by itself when the
// pipeline adds a new year.

import { useEffect } from 'react'
import { useStore } from '../store'

const STEP_MS = 1500
const NONE = []

/** Label the first, last and current year, plus every 5th year when it has room. */
function showTick(n, current, periods) {
  const last = periods.length - 1
  if (n === 0 || n === last || n === current) return true
  const roomy = Math.abs(n - current) > 1 && n > 1 && last - n > 1
  return roomy && Number(periods[n]) % 5 === 0
}

export default function TimeMachine() {
  const periods = useStore((s) => s.index?.periods.annual ?? NONE)
  const period = useStore((s) => s.period)
  const playing = useStore((s) => s.playing)
  const { setPeriod, setPlaying } = useStore.getState()
  const i = periods.indexOf(period)

  const go = (n) => periods[n] && setPeriod(periods[n])

  // Play: step forward one year at a time, stop at the end.
  useEffect(() => {
    if (!playing) return
    const id = setInterval(() => {
      const s = useStore.getState()
      const at = periods.indexOf(s.period)
      if (at >= periods.length - 1) s.setPlaying(false)
      else s.setPeriod(periods[at + 1])
    }, STEP_MS)
    return () => clearInterval(id)
  }, [playing, periods])

  // Keyboard: left/right arrows move through time, space plays/pauses.
  useEffect(() => {
    const onKey = (e) => {
      if (e.target.closest('input, textarea, button')) return
      const s = useStore.getState()
      const at = periods.indexOf(s.period)
      if (e.key === 'ArrowRight') { s.setPlaying(false); go(at + 1) }
      if (e.key === 'ArrowLeft') { s.setPlaying(false); go(at - 1) }
      if (e.key === ' ') { e.preventDefault(); togglePlay() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  function togglePlay() {
    const s = useStore.getState()
    if (!s.playing && s.period === periods.at(-1)) setPeriod(periods[0]) // replay from the start
    setPlaying(!s.playing)
  }

  if (!periods.length) return null

  return (
    <section className="timemachine" aria-label="Time machine">
      <button className="play" onClick={togglePlay} aria-label={playing ? 'Pause' : 'Play through the years'}>
        {playing ? '❚❚' : '▶'}
      </button>
      <button className="step" onClick={() => { setPlaying(false); go(i - 1) }} disabled={i <= 0} aria-label="Previous year">‹</button>

      <div className="scrubber">
        <input
          type="range"
          min={0}
          max={periods.length - 1}
          value={Math.max(i, 0)}
          onChange={(e) => { setPlaying(false); go(Number(e.target.value)) }}
          aria-label="Year"
          aria-valuetext={period}
          style={{ '--progress': `${(Math.max(i, 0) / Math.max(periods.length - 1, 1)) * 100}%` }}
        />
        <div className="ticks" aria-hidden="true">
          {periods.map((p, n) => (
            <span key={p} className={p === period ? 'is-on' : ''} onClick={() => { setPlaying(false); go(n) }}>
              {showTick(n, i, periods) ? p : '·'}
            </span>
          ))}
        </div>
      </div>

      <button className="step" onClick={() => { setPlaying(false); go(i + 1) }} disabled={i >= periods.length - 1} aria-label="Next year">›</button>
      <div className="mode" role="group" aria-label="View by">
        <button className="is-on" aria-pressed="true">Year</button>
        <button disabled title="Quarterly view is coming soon">Quarter</button>
      </div>
    </section>
  )
}
