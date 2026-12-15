// The dock at the bottom: a one-line headline for the period, then the time
// machine (back to start, step, play, step, speed, scrubber), the Year/Quarter
// switch and the "Stack it up" button. The list of periods comes from
// data/index.json, so it grows by itself when the pipeline adds new filings.

import { useEffect, useRef, useState } from 'react'
import { periodLabel, useCompanyYear, useStore } from '../store'
import { headline } from '../lib/headline'

const STEP_MS = { annual: 1500, quarterly: 800 }
const SPEEDS = [1, 2, 4]
const NONE = []

export default function TimeMachine() {
  const mode = useStore((s) => s.mode)
  const periods = useStore((s) => s.index?.periods[mode] ?? NONE)
  const period = useStore((s) => s.period)
  const playing = useStore((s) => s.playing)
  const speed = useStore((s) => s.speed)
  const stacked = useStore((s) => s.stacked)
  const { setPeriod, setPlaying, setMode, setSpeed, setStacked } = useStore.getState()
  const { company, year, prev } = useCompanyYear()
  const [dragging, setDragging] = useState(false)
  const track = useRef()
  const i = Math.max(periods.indexOf(period), 0)
  const last = periods.length - 1
  const frac = last > 0 ? i / last : 0
  const step = STEP_MS[mode] / speed

  const go = (n) => periods[n] && setPeriod(periods[n])

  // Play: step forward one period at a time, stop at the end.
  useEffect(() => {
    if (!playing) return
    const id = setInterval(() => {
      const s = useStore.getState()
      const at = periods.indexOf(s.period)
      if (at >= periods.length - 1) s.setPlaying(false)
      else s.setPeriod(periods[at + 1])
    }, step)
    return () => clearInterval(id)
  }, [playing, periods, step])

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
  const stepBy = (n) => { setPlaying(false); go(i + n) }

  // Dragging the scrubber: jump to the period under the finger/mouse.
  function fromPointer(e) {
    const r = track.current.getBoundingClientRect()
    go(Math.round(Math.min(Math.max((e.clientX - r.left) / r.width, 0), 1) * last))
  }
  const onDown = (e) => { setPlaying(false); setDragging(true); track.current.setPointerCapture(e.pointerId); fromPointer(e) }
  const onMove = (e) => dragging && fromPointer(e)
  const onUp = () => setDragging(false)
  const onSliderKey = (e) => {
    const n = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]
    if (n) { e.preventDefault(); stepBy(n) }
  }

  if (!periods.length) return <section className="dock" aria-label="Time machine" />

  // While playing, the thumb glides at a constant speed so it never stops between periods.
  const glide = playing ? `${step}ms linear` : '500ms cubic-bezier(.2,.8,.2,1)'
  const ticks = periods.map((p, n) => ({ p, n })).filter(({ p, n }) =>
    mode === 'annual'
      ? n === 0 || n === last || (Number(p) % 5 === 0 && n > 1 && last - n > 1)
      : p.endsWith('Q1') && Number(p.slice(0, 4)) % 2 === 1)
  const line = company ? headline(company, year, prev, periodLabel(period)) : ''

  return (
    <section className="dock" aria-label="Time machine">
      <p className="caption" key={line} aria-live="polite">{line}</p>

      <div className="dock-bar">
        <div className="transport">
          <button className="ghost hide-phone" onClick={() => { setPlaying(false); go(0) }} aria-label="Back to the start">
            <svg width="16" height="16" viewBox="0 0 16 16"><path d="M3 3v10M13 3.6v8.8a.6.6 0 0 1-.9.5L5.5 8.5a.6.6 0 0 1 0-1l6.6-4.4a.6.6 0 0 1 .9.5z" /></svg>
          </button>
          <button className="ghost" onClick={() => stepBy(-1)} aria-label="Previous">
            <svg width="16" height="16" viewBox="0 0 16 16"><path d="M10 3 5 8l5 5" /></svg>
          </button>
          <button className={`play ${playing ? 'is-playing' : ''}`} onClick={togglePlay} aria-label={playing ? 'Pause' : 'Play through time'}>
            <svg width="16" height="16" viewBox="0 0 16 16" className="i-play"><path d="M4.5 2.8v10.4a.8.8 0 0 0 1.2.7l8.3-5.2a.8.8 0 0 0 0-1.4L5.7 2.1a.8.8 0 0 0-1.2.7z" /></svg>
            <svg width="16" height="16" viewBox="0 0 16 16" className="i-pause"><rect x="3.5" y="2.5" width="3.2" height="11" rx="1" /><rect x="9.3" y="2.5" width="3.2" height="11" rx="1" /></svg>
          </button>
          <button className="ghost" onClick={() => stepBy(1)} aria-label="Next">
            <svg width="16" height="16" viewBox="0 0 16 16"><path d="m6 3 5 5-5 5" /></svg>
          </button>
          <button className="speed" onClick={() => setSpeed(SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length])} aria-label={`Speed ${speed} times`}>
            {speed}×
          </button>
        </div>

        <div className="scrubber">
          <div
            ref={track}
            className={`track ${dragging ? 'is-dragging' : ''} ${playing ? 'is-playing' : ''}`}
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
            <div className="rail">
              {periods.map((p, n) => <i key={p} className={n <= i ? 'is-past' : ''} style={{ left: `${(n / Math.max(last, 1)) * 100}%` }} />)}
            </div>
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

        <div className={`mode ${mode === 'quarterly' ? 'is-q' : ''}`} role="group" aria-label="View by">
          <button aria-pressed={mode === 'annual'} onClick={() => setMode('annual')}>Year</button>
          <button aria-pressed={mode === 'quarterly'} onClick={() => setMode('quarterly')}>Quarter</button>
        </div>
      </div>

      <div className="dock-foot">
        <button className={`stack-btn ${stacked ? 'is-on' : ''}`} onClick={() => setStacked(!stacked)} aria-pressed={stacked}>
          <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="10" width="10" height="3.5" rx="1" /><rect x="3" y="5.5" width="10" height="3.5" rx="1" /><rect x="3" y="1" width="10" height="3.5" rx="1" /></svg>
          {stacked ? 'Put it back' : 'Stack it up'}
        </button>
        <span className="hint">{stacked ? 'Each tower’s pieces, stacked beside it: where every dollar went.' : 'Drag to turn · Pinch or scroll to zoom · Tap a building'}</span>
      </div>
    </section>
  )
}
