// The one-line headline shown under the city for each period. Built only from
// the data: it picks the biggest change (vs a year earlier) among the items
// that matter for this company, and says it plainly.

import { METRIC_INFO } from '../theme'
import { money, pct, perHundred } from './format'

const CANDIDATES = ['revenue', 'capex', 'rnd', 'operatingIncome', 'netIncome', 'freeCashFlow', 'buybacks', 'stockComp', 'dividends', 'costOfRevenue', 'sga', 'operatingCashFlow']

export function headline(company, year, prev, periodName, per100) {
  if (!year) return `No report for ${periodName} yet.`
  const m = year.metrics
  const rev = m.revenue?.value
  // Per $100 of sales: the two numbers that best show what kind of business this is
  if (per100 && rev) {
    const part = (k) => m[k]?.value == null ? null : perHundred((Math.abs(m[k].value) / rev) * 100)
    const profit = part('netIncome'), built = part('capex')
    const kept = m.netIncome?.value < 0 ? `a ${profit} loss` : `${profit} profit`
    if (profit && built) return `Of every $100 in sales: ${kept}, ${built} on buildings & equipment.`
  }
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
  if (best.ch >= 9) return `${name} jumped ${Math.round(1 + best.ch).toLocaleString('en-US')}-fold to ${money(best.cur)}.`
  const verb = best.ch > 0 ? (best.ch > 0.75 ? 'surged' : 'rose') : best.ch < -0.4 ? 'plunged' : 'fell'
  return `${name} ${verb} ${pct(Math.abs(best.ch))} to ${money(best.cur)}.`
}
