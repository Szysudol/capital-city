// The panel beside the city (a pull-up sheet on phones): the selected year's
// numbers, details for the selected building, and where each number came from.

import { useState } from 'react'
import { METRIC_INFO, STREETS } from '../theme'
import { change, filingUrl, money, monthYear, pct } from '../lib/format'
import { useCompanyYear, useStore, value } from '../store'

export default function DetailPanel() {
  const { company, year, prev } = useCompanyYear()
  const period = useStore((s) => s.period)
  const selected = useStore((s) => s.selected)
  const select = useStore((s) => s.select)
  const [open, setOpen] = useState(false)

  if (!company) return <aside className="panel"><p className="muted">Loading…</p></aside>

  return (
    <aside className={`panel ${open ? 'is-open' : ''}`}>
      <button className="handle" onClick={() => setOpen(!open)} aria-expanded={open}>
        <span className="grip" />
        <span className="handle-title">{company.name} · {period}</span>
        <span className="handle-hint">{open ? 'Hide numbers' : 'Show numbers'}</span>
      </button>

      <div className="panel-body">
        <header className="panel-head">
          <h2>{company.name} <small>{period}</small></h2>
          {year ? (
            <p className="muted">
              Company’s {year.fiscalLabel}: {monthYear(year.start)} – {monthYear(year.end)}.{' '}
              <span title="Each company's fiscal year is placed in the calendar year it mostly covers, so companies line up.">
                {company.fiscalYearEnd}.
              </span>
            </p>
          ) : (
            <p className="muted">No annual report for {period} yet.</p>
          )}
        </header>

        {selected && year && <SelectedCard metric={selected} company={company} year={year} prev={prev} />}

        {STREETS.map((street) => (
          <section key={street.id} className="metric-list">
            <h3>{street.title}</h3>
            <ul>
              {street.metrics.map((m) => {
                const v = value(year, m)
                const c = change(v, value(prev, m))
                return (
                  <li key={m}>
                    <button className={selected === m ? 'is-on' : ''} onClick={() => select(selected === m ? null : m)}>
                      <i style={{ background: METRIC_INFO[m].color }} />
                      <span className="name">{METRIC_INFO[m].name}</span>
                      <span className="val">{money(v)}</span>
                      <span className={`chg ${c > 0 ? 'up' : c < 0 ? 'down' : ''}`}>{c == null ? '' : pct(c, true)}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>
        ))}

        <section className="insights">
          <h3>What changed</h3>
          <p className="muted">Automatic, data-backed insights for each year arrive in the next version.</p>
        </section>

        <footer className="source muted">
          Source: SEC EDGAR filings (10-K annual reports). Changes are vs. the year before.{' '}
          <a href="https://github.com/Szysudol/where-big-tech-spends/blob/main/DATA_QUALITY.md" target="_blank" rel="noreferrer">Data notes</a>
        </footer>
      </div>
    </aside>
  )
}

function SelectedCard({ metric, company, year, prev }) {
  const info = METRIC_INFO[metric]
  const entry = year.metrics[metric] ?? {}
  const v = entry.value ?? null
  const c = change(v, value(prev, metric))
  const rev = value(year, 'revenue')
  const share = v != null && rev ? v / rev : null

  return (
    <div className="selected" style={{ '--accent': info.color }}>
      <div className="selected-top">
        <h3>{info.name}</h3>
        <button className="close" onClick={() => useStore.getState().select(null)} aria-label="Close">×</button>
      </div>
      <div className="big">{money(v)}</div>
      {v != null && (
        <p className="stats">
          {c != null && <span className={c > 0 ? 'up' : 'down'}>{pct(c, true)} vs {prev.key}</span>}
          {share != null && metric !== 'revenue' && <span>{pct(share)} of revenue</span>}
        </p>
      )}
      <p className="about">{info.about}</p>
      <p className="provenance muted">
        {v == null && (entry.flag === 'not_reported'
          ? 'Not reported: this company doesn’t report this item in its filings.'
          : 'Not available: no reliable full-year figure was found in the SEC data, so it’s left blank rather than estimated.')}
        {entry.derived && 'Calculated from reported numbers. '}
        {entry.tag && entry.tag !== 'manual' && <>From <code>{entry.tag}</code>{entry.accn && <> in the <a href={filingUrl(company.cik, entry.accn)} target="_blank" rel="noreferrer">{entry.form} filed {entry.filed}</a></>}.</>}
        {entry.tag === 'manual' && <>Entered by hand from <a href={entry.source} target="_blank" rel="noreferrer">this filing</a>.</>}
      </p>
    </div>
  )
}
