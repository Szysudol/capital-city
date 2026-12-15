// The time machine: a smooth scrubber across every available year or quarter,
// plus play/pause and a Year/Quarter switch. The list of periods comes from
// data/index.json, so it grows by itself when the pipeline adds new filings.

import { useEffect, useRef, useState } from 'react'
import { periodLabel, useStore } from '../store'

const STEP_MS = { annual: 1500, quarterly: 800 }
const NONE = []

export default function TimeMachine() {
  const mode = useStore((s) => s.mode)
  const periods = useStore((s) => s.index?.periods[mode] ?? NONE)
  const period = useStore((s) => s.period)
  const playing = useStore((s) => s.playing)
  const { setPeriod, setPlaying, setMode } = useStore.getState()
  const [dragging, setDragging] = useState(false)
  const track = useRef()
  const i = Math.max(periods.indexOf(period), 0)
  const last = periods.length - 1
  const frac = last > 0 ? i / last : 0

  const go = (n) => periods[n] && setPeriod(periods[n])

  // Play: step forward one period at a time, stop at the end.
  useEffect(() => {
    if (!playing) return
    const id = setInterval(() => {
      const s = useStore.getState()
      const at = periods.indexOf(s.period)
      if (at >= periods.length - 1) s.setPlaying(false)
      else s.setPeriod(periods[at + 1])
    }, STEP_MS[mode])
    return () => clearInterval(id)
  }, [playing, periods, mode])

  // Keyboard: left/right arrows move through time, space plays/pauses.
  useEffect(() => {
    const onKey = (e) => {
      if (e.target.closest('input, textarea, button, [role=slider]')) return
      if (e.key === 'ArrowRight') { setPlaying(false); go(periods.indexOf(useStore.getState().period) + 1) }
      if (e.key === 'ArrowLeft') { setPlaying(false); go(periods.indexOf(useStore.getState().period) - 1) }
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

  // Dragging the scrubber: jump to the period under the finger/mouse.
  function fromPointer(e) {
    const r = track.current.getBoundingClientRect()
    go(Math.round(Math.min(Math.max((e.clientX - r.left) / r.width, 0), 1) * last))
  }
  const onDown = (e) => { setPlaying(false); setDragging(true); track.current.setPointerCapture(e.pointerId); fromPointer(e) }
  const onMove = (e) => dragging && fromPointer(e)
  const onUp = () => setDragging(false)
  const onSliderKey = (e) => {
    const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]
    if (step) { e.preventDefault(); setPlaying(false); go(i + step) }
  }

  if (!periods.length) return null

  // While playing, the thumb glides at a constant speed so it never stops between periods.
  const glide = playing ? `${STEP_MS[mode]}ms linear` : '450ms cubic-bezier(.2,.8,.2,1)'
  const ticks = periods.map((p, n) => ({ p, n })).filter(({ p, n }) =>
    mode === 'annual'
      ? n === 0 || n === last || (Number(p) % 5 === 0 && n > 1 && last - n > 1)
      : p.endsWith('Q1') && Number(p.slice(0, 4)) % 2 === 1)

  return (
    <section className="timemachine" aria-label="Time machine">
      <button className="play" onClick={togglePlay} aria-label={playing ? 'Pause' : 'Play through time'}>
        {playing
          ? <svg width="16" height="16" viewBox="0 0 16 16"><rect x="3" y="2" width="3.5" height="12" rx="1" /><rect x="9.5" y="2" width="3.5" height="12" rx="1" /></svg>
          : <svg width="16" height="16" viewBox="0 0 16 16"><path d="M4 2.5v11a1 1 0 0 0 1.5.9l9-5.5a1 1 0 0 0 0-1.8l-9-5.5A1 1 0 0 0 4 2.5z" /></svg>}
      </button>

      <div className="scrubber">
        <div
          ref={track}
          className={`track ${dragging ? 'is-dragging' : ''}`}
          role="slider"
          tabIndex={0}
          aria-label={mode === 'annual' ? 'Year' : 'Quarter'}
          aria-valuemin={0}
          aria-valuemax={last}
          aria-valuenow={i}
          aria-valuetext={periodLabel(period)}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          onKeyDown={onSliderKey}
          style={{ '--glide': glide }}
        >
          <div className="rail" />
          <div className="fill" style={{ transform: `scaleX(${frac})` }} />
          <div className="thumb" style={{ left: `${frac * 100}%` }}>
            <span className="bubble">{periodLabel(period)}</span>
          </div>
        </div>
        <div className="ticks" aria-hidden="true">
          {ticks.map(({ p, n }) => (
            <span key={p} style={{ left: `${(n / Math.max(last, 1)) * 100}%` }}>{p.slice(0, 4)}</span>
          ))}
        </div>
      </div>

      <div className="mode" role="group" aria-label="View by">
        <button className={mode === 'annual' ? 'is-on' : ''} aria-pressed={mode === 'annual'} onClick={() => setMode('annual')}>Year</button>
        <button className={mode === 'quarterly' ? 'is-on' : ''} aria-pressed={mode === 'quarterly'} onClick={() => setMode('quarterly')}>Quarter</button>
      </div>
    </section>
  )
}
