// Top right: the company you are looking at, in its own colour, beside the
// period in big type (each digit rolls when it changes, like an odometer);
// which part of the company's own fiscal year it is; and three headline
// numbers that count up and down as time moves. Its width is shared as
// --readout-w, so the title and buttons on the left always keep clear of it.

import { useLayoutEffect, useRef } from 'react'
import { monthYear } from '../lib/format'
import Rolling from '../lib/Rolling'
import { periodLabel, useCompanyYear, useStore } from '../store'

export default function Readout() {
  const { company, year, meta } = useCompanyYear()
  const period = useStore((s) => s.period)
  const panelOpen = useStore((s) => s.panelOpen)
  const setPanelOpen = useStore((s) => s.setPanelOpen)
  const box = useRef()
  const shown = !!(company && period)
  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    const share = () => document.documentElement.style.setProperty('--readout-w', `${Math.ceil(el.offsetWidth)}px`)
    let frame = 0
    // pass the width on in the next frame, so the top bar resizing doesn't land inside this same observer round
    const ro = new ResizeObserver(() => { cancelAnimationFrame(frame); frame = requestAnimationFrame(share) })
    ro.observe(el)
    share()
    return () => { ro.disconnect(); cancelAnimationFrame(frame) }
  }, [shown])
  if (!shown) return null
  const label = periodLabel(period)
  const m = year?.metrics ?? {}

  return (
    <div className="readout" ref={box}>
      <div className="readout-head">
        {meta && (
          // a new badge (and its pop-in) each time the company changes
          <p key={meta.ticker} className="now" style={{ '--brand': meta.color, '--on-brand': inkOn(meta.color) }} aria-live="polite">
            <span className="sr-only">Showing </span>{meta.name}
          </p>
        )}
        <div className="period" aria-label={label}>
          {[...label].map((ch, i) => (
            <span key={`${i}-${ch}`} className="digit" aria-hidden="true">{ch === ' ' ? ' ' : ch}</span>
          ))}
        </div>
      </div>
      <p className="period-sub">
        {year ? <>{company.name}’s {year.fiscalLabel} · {monthYear(year.start)} – {monthYear(year.end)}</> : <>No report yet</>}
      </p>
      <dl className="headline-stats">
        <div><dt>brought in</dt><dd><Rolling value={m.revenue?.value ?? null} /></dd></div>
        <div className="hide-phone"><dt>kept as profit</dt><dd className={m.netIncome?.value < 0 ? 'neg' : ''}><Rolling value={m.netIncome?.value ?? null} /></dd></div>
        <div className="hide-phone"><dt>built with (capex)</dt><dd><Rolling value={m.capex?.value ?? null} /></dd></div>
      </dl>
      <button className="numbers-btn hide-phone" onClick={() => setPanelOpen(!panelOpen)} aria-expanded={panelOpen}>
        {panelOpen ? 'Hide the numbers' : 'All the numbers'}
        <svg width="12" height="12" viewBox="0 0 16 16" aria-hidden="true"><path d={panelOpen ? 'm6 3 5 5-5 5' : 'M10 3 5 8l5 5'} /></svg>
      </button>
    </div>
  )
}

/** Black or white writing, whichever reads better on this colour. */
function inkOn(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.4 ? '#141414' : '#ffffff'
}
