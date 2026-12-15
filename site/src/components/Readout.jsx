// Top right: the period in big type (each digit rolls when it changes, like
// an odometer), which part of the company's own fiscal year it is, and three
// headline numbers that count up and down as time moves.

import { monthYear } from '../lib/format'
import Rolling from '../lib/Rolling'
import { periodLabel, useCompanyYear, useStore } from '../store'

export default function Readout() {
  const { company, year } = useCompanyYear()
  const period = useStore((s) => s.period)
  const panelOpen = useStore((s) => s.panelOpen)
  const setPanelOpen = useStore((s) => s.setPanelOpen)
  if (!company || !period) return null
  const label = periodLabel(period)
  const m = year?.metrics ?? {}

  return (
    <div className="readout">
      <div className="period" aria-label={label}>
        {[...label].map((ch, i) => (
          <span key={`${i}-${ch}`} className="digit" aria-hidden="true">{ch === ' ' ? ' ' : ch}</span>
        ))}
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
