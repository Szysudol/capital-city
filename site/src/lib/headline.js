// The one-line headline shown under the city for each period. Built only from
// the data: it picks the biggest change (vs a year earlier) among the items
// that matter for this company, and says it plainly.

import { METRIC_INFO } from '../theme'
import { money, pct } from './format'

const CANDIDATES = ['revenue', 'capex', 'rnd', 'operatingIncome', 'netIncome', 'buybacks', 'dividends', 'costOfRevenue', 'sga', 'operatingCashFlow']

export function headline(company, year, prev, periodName) {
  if (!year) return `No report for ${periodName} yet.`
  const m = year.metrics
  const rev = m.revenue?.value
  let best = null
  for (const k of CANDIDATES) {
    const cur = m[k]?.value, before = prev?.metrics[k]?.value
    if (cur == null || before == null || before <= 0 || cur <= 0) continue
    if (k !== 'revenue' && rev && cur < rev * 0.03) continue // ignore tiny items
    const ch = (cur - before) / before
    const score = Math.abs(ch) * (k === 'revenue' ? 1.3 : 1)
    if (!best || score > best.score) best = { k, cur, before, ch, score }
  }
  if (!best) return rev != null ? `${company.name} brought in ${money(rev)} in ${periodName}.` : ''
  const name = METRIC_INFO[best.k].name
  if (Math.abs(best.ch) < 0.005) return `${name} held steady at ${money(best.cur)}.`
  const verb = best.ch > 0 ? (best.ch > 0.75 ? 'surged' : 'rose') : best.ch < -0.4 ? 'plunged' : 'fell'
  return `${name} ${verb} ${pct(Math.abs(best.ch))} to ${money(best.cur)}.`
}
