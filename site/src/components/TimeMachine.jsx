// The dock at the bottom: one slim box with the headline for the period over
// the time machine (back to start, step, play, step, speed, scrubber), and under
// it the view switches (Dollars / Per $100 of sales, Year / Quarter) and a "Made by" credit. The list of periods comes from
// data/index.json (the selected company's own years), so it grows by itself when the
// pipeline adds new filings and never plays into a year a company hasn't reported.

import { useEffect, useRef, useState } from 'react'
import { periodLabel, periodsFor, useCompanyYear, useRival, useStore } from '../store'
import { duelHeadline, headline } from '../lib/headline'
import { moments } from '../lib/moments'
import { Duel } from './Readout'

const STEP_MS = { annual: 1500, quarterly: 800 }
const SPEEDS = [1, 2, 4]
const NONE = []

export default function TimeMachine() {
  const mode = useStore((s) => s.mode)
  const periods = useStore((s) => (s.index ? periodsFor(s.index, s.ticker, mode) : NONE))
  const hasQuarters = useStore((s) => !s.index || periodsFor(s.index, s.ticker, 'quarterly').length > 0)
  const period = useStore((s) => s.period)
  const playing = useStore((s) => s.playing)
  const speed = useStore((s) => s.speed)
  const per100 = useStore((s) => s.per100)
  const night = useStore((s) => s.night)
  const { setPeriod, setPlaying, setMode, setSpeed, setPer100, setNight } = useStore.getState()
  const { company, year, prev } = useCompanyYear()
  const rival = useRival()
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
    if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); setPlaying(false); setPeriod(periods[e.key === 'Home' ? 0 : periods.length - 1]) }
  }

  if (!periods.length) return <section className="dock" aria-label="Time machine" />

  // While playing, the thumb glides at a constant speed so it never stops between periods.
  const glide = playing ? `${step}ms linear` : '500ms cubic-bezier(.2,.8,.2,1)'
  const ticks = periods.map((p, n) => ({ p, n })).filter(({ p, n }) =>
    mode === 'annual'
      ? n === 0 || n === last || (Number(p) % 5 === 0 && n > 1 && last - n > 1)
      // (a year label too close to the first one is skipped, so on a phone they never run into each other)
      : n === 0 || (p.endsWith('Q1') && Number(p.slice(0, 4)) % 2 === 1 && n > Math.max(2, last * 0.16)))
  // in a duel the line compares the two companies; otherwise it tells this company's story for the period
  const line = !company ? '' : rival ? duelHeadline(company, year, rival.company, rival.year, periodLabel(period), per100) : headline(company, year, prev, periodLabel(period), per100)
  const marks = moments(company?.[mode]).filter((m) => periods.includes(m.key))
  const here = marks.find((m) => m.key === period)

  return (
    <section className="dock" aria-label="Time machine">
      <div className="dock-bar">
        {/* just above the box: the credit (phones only; on a computer it stays down by the switches) and Duel */}
        <div className="dock-top">
          <a className="made-by made-by-top" href="https://www.linkedin.com/in/szymonpsudol/" target="_blank" rel="noopener noreferrer" title="Szymon Sudol on LinkedIn">Made by <b>Szymon Sudol</b></a>
          <Duel />
        </div>
        <p className="caption" key={line} aria-live="polite">
          {here && !rival && <span className={`moment-tag is-${here.kinds[0]}`}>★ {here.labels.join(' · ')}</span>}
          {line}
        </p>
        <div className="dock-controls">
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
                {/* a small notch for every year or quarter you can stop on (a taller one where each year starts) */}
                {periods.map((p, n) => <i key={p} className={mode === 'annual' || p.endsWith('Q1') ? 'is-year' : ''} style={{ left: `${(n / Math.max(last, 1)) * 100}%` }} />)}
              </div>
              <div className="fill" style={{ transform: `scaleX(${frac})` }} />
              {/* the company's biggest moments: tap one to jump there */}
              {marks.map((m) => (
                <button
                  key={m.key}
                  className={`moment is-${m.kinds[0]} ${m.key === period ? 'is-here' : ''}`}
                  style={{ left: `${(periods.indexOf(m.key) / Math.max(last, 1)) * 100}%` }}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => { e.stopPropagation(); setPlaying(false); setPeriod(m.key) }}
                  aria-label={`${m.labels.join(', ')} (${periodLabel(m.key)})`}
                >
                  <span className="moment-tip">{periodLabel(m.key)}: {m.labels.join(' · ')}</span>
                </button>
              ))}
              <div className="thumb" style={{ left: `${frac * 100}%` }}>
                <span className="bubble">{periodLabel(period)}</span>
              </div>
            </div>
            <div className="ticks" aria-hidden="true">
              {ticks.map(({ p, n }) => (
                <span key={p} className={n === 0 ? 'is-start' : n === last ? 'is-end' : ''} style={{ left: `${(n / Math.max(last, 1)) * 100}%` }}>{p.slice(0, 4)}</span>
              ))}
            </div>
          </div>

        </div>
      </div>

      <div className="dock-foot">
        {/* Dollars, or every tower as a share of sales: the view for comparing companies */}
        <div className={`mode unit ${per100 ? 'is-q' : ''}`} role="group" aria-label="Show the towers as">
          <button aria-pressed={!per100} onClick={() => setPer100(false)}>Dollars</button>
          <button aria-pressed={per100} onClick={() => setPer100(true)}>Per $100<span className="hide-phone"> of sales</span></button>
        </div>
        <div className={`mode unit ${mode === 'quarterly' ? 'is-q' : ''}`} role="group" aria-label="View by">
          <button aria-pressed={mode === 'annual'} onClick={() => setMode('annual')}>Year</button>
          <button aria-pressed={mode === 'quarterly'} onClick={() => setMode('quarterly')} disabled={!hasQuarters}
            title={hasQuarters ? undefined : 'No quarterly reports filed yet'}>Quarter</button>
        </div>
        {/* day or night in the city */}
        <div className={`mode unit sky ${night ? 'is-q' : ''}`} role="group" aria-label="Time of day">
          <button aria-pressed={!night} onClick={() => setNight(false)} title="Daytime">
            <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="3" /><path d="M8 1.5v1.6M8 12.9v1.6M1.5 8h1.6M12.9 8h1.6M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M3.4 12.6l1.1-1.1M11.5 4.5l1.1-1.1" /></svg>
            <span>Day</span>
          </button>
          <button aria-pressed={night} onClick={() => setNight(true)} title="Nighttime">
            <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M13.2 10.2A5.6 5.6 0 0 1 5.8 2.8a5.6 5.6 0 1 0 7.4 7.4z" /></svg>
            <span>Night</span>
          </button>
        </div>
        <a className="made-by" href="https://www.linkedin.com/in/szymonpsudol/" target="_blank" rel="noopener noreferrer" title="Szymon Sudol on LinkedIn">Made by <b>Szymon Sudol</b></a>
      </div>
    </section>
  )
}
