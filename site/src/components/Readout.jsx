// Top right: the company you are looking at, in its own colour, beside the
// period in big type (each digit rolls when it changes, like an odometer);
// which part of the company's own fiscal year it is; and three headline
// numbers that count up and down as time moves. Its width is shared as
// --readout-w, so the title and buttons on the left always keep clear of it.

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { monthYear } from '../lib/format'
import Rolling from '../lib/Rolling'
import { periodLabel, useCompanyYear, useStore } from '../store'
import { DISTRICTS } from '../theme'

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
      {/* the two actions side by side: start a duel, open all the numbers */}
      <div className="readout-actions">
        <Duel />
        <button className="numbers-btn hide-phone" onClick={() => setPanelOpen(!panelOpen)} aria-expanded={panelOpen}>
          {panelOpen ? 'Hide the numbers' : 'All the numbers'}
          <svg width="12" height="12" viewBox="0 0 16 16" aria-hidden="true"><path d={panelOpen ? 'm6 3 5 5-5 5' : 'M10 3 5 8l5 5'} /></svg>
        </button>
      </div>
    </div>
  )
}

/**
 * The duel: pick a second company and its towers stand beside this one's, lot by
 * lot, on one shared scale. Shows "Duel" to start one, or "vs <company>" with an
 * x to end it. The list has every company, by neighborhood.
 */
function Duel() {
  const index = useStore((s) => s.index)
  const ticker = useStore((s) => s.ticker)
  const rival = useStore((s) => s.rival)
  const setRival = useStore((s) => s.setRival)
  const [open, setOpen] = useState(false)
  const box = useRef()
  useEffect(() => {
    if (!open) return
    const away = (e) => { if (!box.current?.contains(e.target)) setOpen(false) }
    const esc = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', away)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', esc) }
  }, [open])
  if (!index) return null
  const other = rival && index.companies.find((c) => c.ticker === rival)
  const pick = (t) => { setRival(t); setOpen(false) }
  return (
    <div className="duel" ref={box}>
      {other ? (
        <p className="duel-on">
          <span>vs</span>
          <button className="duel-rival" style={{ '--brand': other.color, '--on-brand': inkOn(other.color) }} onClick={() => setOpen(!open)} aria-expanded={open} title="Pick another company to duel">{other.name}</button>
          <button className="duel-end" onClick={() => setRival(null)} aria-label="End the duel" title="End the duel">
            <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><path d="M2 2l6 6M8 2 2 8" /></svg>
          </button>
        </p>
      ) : (
        <button className="duel-btn" onClick={() => setOpen(!open)} aria-expanded={open} title="Put a second company's towers beside these, on the same scale">
          <svg width="13" height="13" viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 2.5 9 9M2.5 2.5h3M2.5 2.5v3M13.5 2.5 7 9M13.5 2.5h-3M13.5 2.5v3M4 12l2-2M12 12l-2-2M3 13.5l1.5-1.5M13 13.5 11.5 12" /></svg>
          Duel
        </button>
      )}
      {open && (
        <div className="duel-menu" role="menu">
          <p className="duel-title">Duel against…</p>
          {DISTRICTS.map((d) => {
            const list = index.companies.filter((c) => c.category === d.category && c.ticker !== ticker).sort((a, b) => a.name.localeCompare(b.name))
            if (!list.length) return null
            return (
              <div key={d.id} className="duel-group">
                <p>{d.name}</p>
                <div>
                  {list.map((c) => (
                    <button key={c.ticker} role="menuitem" className={c.ticker === rival ? 'is-on' : ''} style={{ '--brand': c.color }}
                      onPointerEnter={() => useStore.getState().loadCompany(c.ticker, true)} onClick={() => pick(c.ticker)}>
                      <i aria-hidden="true" />{c.name}
                    </button>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

/** Black or white writing, whichever reads better on this colour. */
function inkOn(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.4 ? '#141414' : '#ffffff'
}
