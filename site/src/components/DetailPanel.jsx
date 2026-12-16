// The panel beside the city (a pull-up sheet on phones): the period's numbers,
// and a full explanation card for the selected building.

import { useEffect, useRef } from 'react'
import { METRIC_INFO, STREETS } from '../theme'
import { change, filingUrl, money, monthYear, pct, perHundred } from '../lib/format'
import { periodLabel, shown, useCompanyYear, useStore, value, yearEarlier } from '../store'
import Icon from './Icon'
import Rolling from '../lib/Rolling'

/** Phones: drag the sheet's handle up or down to open or close it (a quick flick is enough); a plain tap still toggles it. */
function useSheetSwipe(open, setOpen) {
  const drag = useRef(null)
  const panelOf = (el) => el.closest('.panel')
  return {
    onPointerDown(e) {
      const panel = panelOf(e.currentTarget)
      e.currentTarget.setPointerCapture?.(e.pointerId)
      drag.current = { y: e.clientY, t: performance.now(), dy: 0, moved: false, travel: panel.offsetHeight - e.currentTarget.offsetHeight }
    },
    onPointerMove(e) {
      const d = drag.current
      if (!d) return
      d.dy = e.clientY - d.y
      if (Math.abs(d.dy) > 6) d.moved = true
      if (!d.moved) return
      const at = Math.min(Math.max((open ? 0 : d.travel) + d.dy, 0), d.travel)
      const panel = panelOf(e.currentTarget)
      panel.style.transition = 'none'
      panel.style.transform = `translateY(${at}px)`
    },
    onPointerUp(e) {
      const d = drag.current
      if (!d?.moved) return // a tap: the click below handles it
      const speed = d.dy / Math.max(performance.now() - d.t, 1) // px per ms; negative is upward
      const panel = panelOf(e.currentTarget)
      panel.style.transition = ''
      panel.style.transform = '' // glide from here to wherever the class puts it
      const next = open ? !(d.dy > d.travel * 0.25 || speed > 0.5) : d.dy < -d.travel * 0.25 || speed < -0.5
      setOpen(next)
      d.swiped = true
    },
    onPointerCancel(e) {
      const panel = panelOf(e.currentTarget)
      panel.style.transition = ''
      panel.style.transform = ''
      drag.current = null
    },
    onClick() {
      if (drag.current?.swiped) { drag.current = null; return } // the swipe already decided
      drag.current = null
      setOpen(!open)
    },
  }
}

export default function DetailPanel() {
  const { company, year, prev, mode, per100 } = useCompanyYear()
  const period = useStore((s) => s.period)
  const selected = useStore((s) => s.selected)
  const select = useStore((s) => s.select)
  const open = useStore((s) => s.sheetOpen)
  const setOpen = useStore((s) => s.setSheetOpen)
  const panelShown = useStore((s) => s.panelOpen)
  const setShown = useStore((s) => s.setPanelOpen)
  const swipe = useSheetSwipe(open, setOpen)

  if (!company) return <aside className="panel"><p className="muted pad">Loading…</p></aside>
  const vsLabel = mode === 'annual' ? 'vs year before' : `vs ${periodLabel(yearEarlier(period))}`

  return (
    <aside className={`panel ${open ? 'is-open' : ''} ${panelShown ? 'is-shown' : ''}`}>
      <button className="handle" {...swipe} aria-expanded={open}>
        <span className="grip" />
        <span className="handle-title">{company.name} · {periodLabel(period)}</span>
        <span className="handle-hint">{open ? 'Hide' : 'Details'}</span>
      </button>

      <div className="panel-body">
        <header className="panel-head">
          <div className="panel-title">
            <h2>{company.name} <small>{periodLabel(period)}</small></h2>
            <button className="close" onClick={() => { setShown(false); select(null) }} aria-label="Close the numbers">×</button>
          </div>
          {company.about && <p className="company-about">{company.about}</p>}
          {year ? (
            <p className="muted">
              Company’s {year.fiscalLabel}: {monthYear(year.start)} – {monthYear(year.end)}. {company.fiscalYearEnd}.
            </p>
          ) : (
            <p className="muted">No report for {periodLabel(period)} {mode === 'quarterly' ? 'quarter ' : ''}yet.</p>
          )}
        </header>

        {selected && <SelectedCard key={selected} metric={selected} />}

        {!selected && <p className="tip">Tap any tower (or a row below) to see what it means in plain English and why it changed.</p>}

        {STREETS.map((street) => (
          <section key={street.id} className="metric-list">
            <h3>{street.title}</h3>
            <p className="street-sub">{street.subtitle}{per100 && <> · <b>per $100 of sales</b></>}</p>
            <ul>
              {street.metrics.map((m) => {
                const v = shown(year, m, per100)
                const before = shown(prev, m, per100)
                // dollars: % change; per $100: how many dollars (of every $100) it moved
                const c = per100 ? (v == null || before == null ? null : v - before) : change(v, before)
                return (
                  <li key={m}>
                    <button className={selected === m ? 'is-on' : ''} onClick={() => select(selected === m ? null : m)}>
                      <Icon metric={m} size={17} />
                      <span className="name">{METRIC_INFO[m].plain}<small>{METRIC_INFO[m].name}</small></span>
                      <span className={`val ${v < 0 ? 'neg' : ''}`}>{per100 ? perHundred(v) : money(v)}</span>
                      <span className={`chg ${c > 0.05 ? 'up' : c < -0.05 ? 'down' : ''}`}>{c == null ? '' : per100 ? (c > 0 ? '+' : '') + perHundred(c) : pct(c, true)}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>
        ))}
        <p className="muted small">Changes are {vsLabel}.</p>

        <footer className="source muted small">
          Source: SEC EDGAR filings ({mode === 'annual' ? '10-K annual reports' : '10-Q and 10-K reports'}).
          Companies’ fiscal years differ; each period is placed in the calendar {mode === 'annual' ? 'year' : 'quarter'} it mostly covers so companies line up.{' '}
          <a href="https://github.com/Szysudol/capital-city/blob/main/DATA_QUALITY.md" target="_blank" rel="noreferrer">Data notes</a>
        </footer>
      </div>
    </aside>
  )
}

/** Everything about one building for the selected period. */
function SelectedCard({ metric }) {
  const { company, year, prev, list, mode, meta } = useCompanyYear()
  const ticker = useStore((s) => s.ticker)
  const period = useStore((s) => s.period)
  const notes = useStore((s) => s.insights[`${ticker}-${mode}`]?.[period]?.[metric])
  const loaded = useStore((s) => !!s.insights[`${ticker}-${mode}`])
  const written = useStore((s) => s.written)
  const index = useStore((s) => s.index)
  const info = METRIC_INFO[metric]
  const entry = year?.metrics[metric] ?? {}
  const v = entry.value ?? null
  const c = change(v, value(prev, metric))
  const accent = meta?.style.accent
  const card = useRef()
  // whenever a different item is picked, scroll the panel back to its very top: the company name, then this card right under it
  useEffect(() => {
    for (let el = card.current?.parentElement; el; el = el.parentElement) {
      if (el.scrollHeight > el.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(el).overflowY)) el.scrollTo({ top: 0, behavior: 'smooth' })
      if (el.classList.contains('panel')) break
    }
  }, [metric])

  // Written notes for this period (in quarter view, the notes for that whole year show too)
  const context = (written?.entries ?? []).filter((w) =>
    (w.mode === mode && w.period === period || mode === 'quarterly' && w.mode === 'annual' && period?.startsWith(w.period)) &&
    (w.metric ?? metric) === metric &&
    (w.ticker === ticker || w.ticker === meta?.category || w.ticker === 'all'))

  return (
    <article ref={card} className="selected" style={{ '--accent': accent }}>
      <div className="selected-top">
        <span className="selected-icon"><Icon metric={metric} size={22} /></span>
        <h3>{info.plain}<small>{info.name}</small></h3>
        <button className="close" onClick={() => useStore.getState().select(null)} aria-label="Close details">×</button>
      </div>
      <div className={`big ${v < 0 ? 'neg' : ''}`}><Rolling value={v} /></div>
      {c != null && (
        <p className="stats">
          <span className={c > 0 ? 'up' : 'down'}>{pct(c, true)}</span> {c >= 9 ? 'the amount in' : 'vs'} {mode === 'annual' ? prev.key : periodLabel(prev.key)}
        </p>
      )}

      {metric !== 'revenue' && v != null && value(year, 'revenue') > 0 && (
        <p className="per100-line">
          Equal to <b>{perHundred(shown(year, metric, true))}</b> for every $100 of sales
          {prev && shown(prev, metric, true) != null && <> ({perHundred(shown(prev, metric, true))} {mode === 'annual' ? 'a year earlier' : `in ${periodLabel(prev.key)}`})</>}.
        </p>
      )}

      <History list={list} metric={metric} period={period} />

      <section className="explain">
        <h4>What is this?</h4>
        <p><Rich text={info.about} /></p>
        {metric === 'acquisitions' && v < 0 && (
          <p>It’s below zero here because the companies bought came with more cash than was paid for them.</p>
        )}
        <p className="like"><span>Think of it like</span> <Rich text={info.like} /></p>
        <h4>What makes it go up or down?</h4>
        <p><Rich text={info.why} /></p>
      </section>

      <section className="notes">
        <h4><span className="badge written">Written</span> Why {company.name}’s changed</h4>
        {context.length ? (
          <ul>
            {context.map((w, i) => (
              <li key={i}>
                <Rich text={w.text} />{' '}
                {w.sources?.map((s, j) => <a key={j} href={s} target="_blank" rel="noreferrer">[annual report]</a>)}
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted small">No written explanation for {periodLabel(period)} yet. The numbers below show what changed. Reasons that can’t be read from the numbers are added here by hand, with a link to the source.</p>
        )}
      </section>

      <section className="notes">
        <h4><span className="badge data">Data</span> What the numbers show</h4>
        {v == null ? (
          <p className="muted small">
            {entry.flag === 'not_reported'
              ? `${company.name} doesn’t report this item in its filings, so there is nothing to show.`
              : 'No reliable figure was found in the SEC data for this period, so it’s left blank rather than estimated.'}
          </p>
        ) : !loaded ? (
          <p className="muted small">Loading…</p>
        ) : notes?.length ? (
          <ul>
            {notes.map((n, i) => (
              <li key={i}>
                {n.text}
                {n.basis.length > 0 && (
                  <details>
                    <summary>Numbers behind this</summary>
                    <table>
                      <tbody>
                        {n.basis.map((b, j) => (
                          <tr key={j}>
                            <td>{index.companies.find((x) => x.ticker === b.ticker)?.name}</td>
                            <td>{METRIC_INFO[b.metric]?.name}</td>
                            <td>{periodLabel(b.period)}</td>
                            <td className="num">{money(b.value)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </details>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted small">Not enough earlier data to compare this period.</p>
        )}
      </section>


      <p className="provenance muted small">
        {entry.derived && (entry.method === 'year-to-date difference'
          ? 'Calculated as this quarter’s year-to-date total minus the previous quarter’s. '
          : 'Calculated from reported numbers. ')}
        {entry.tag && entry.tag !== 'manual' && <>From the XBRL tag <code>{entry.tag}</code>{entry.accn && <> in the <a href={filingUrl(company.cik, entry.accn)} target="_blank" rel="noreferrer">{entry.form} filed {entry.filed}</a></>}.</>}
        {entry.tag === 'manual' && <>Entered by hand from <a href={entry.source} target="_blank" rel="noreferrer">this filing</a>.</>}
      </p>
    </article>
  )
}

/** A small bar chart of this metric over every period, with the current one highlighted. */
function History({ list, metric, period }) {
  const vals = list.map((r) => ({ key: r.key, v: r.metrics[metric]?.value ?? null }))
  const max = Math.max(...vals.map((x) => Math.abs(x.v ?? 0)), 1)
  const w = 100 / Math.max(vals.length, 1)
  return (
    <svg className="history" viewBox="0 0 100 30" preserveAspectRatio="none" role="img" aria-label="History over time">
      {vals.map((x, i) => {
        const h = x.v == null ? 0 : Math.max((Math.abs(x.v) / max) * 28, 0.6)
        return (
          <rect key={x.key} style={{ '--i': i }} x={i * w + w * 0.15} width={w * 0.7} y={30 - h} height={h}
                className={`${x.key === period ? 'is-now' : ''} ${x.v < 0 ? 'neg' : ''}`}>
            <title>{`${periodLabel(x.key)}: ${money(x.v)}`}</title>
          </rect>
        )
      })}
    </svg>
  )
}

/** Text where **key phrases** are highlighted, so the main point jumps out. */
function Rich({ text }) {
  return text.split(/\*\*(.+?)\*\*/g).map((part, i) => (i % 2 ? <mark key={i}>{part}</mark> : part))
}
