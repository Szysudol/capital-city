// The one-line headline shown in the time machine for each period. Built only from
// the data, comparing with the same period a year earlier. It tells the one thing
// most worth knowing about that period:
//   1. a turning point: the company swung from profit to loss or back;
//   2. otherwise the change that is both big in dollars (against the company's sales)
//      and big in percent, so neither a routine 6% rise in sales nor a 254% jump in a
//      small item wins on its own; leaning towards what the city is about: sales,
//      profit, building and research.

import { money, pct, perHundred } from './format'

// What each item is called in a sentence, and how much it counts when picking the story
const STORY = {
  revenue: { name: 'Sales', weight: 1.6 },
  netIncome: { name: 'Profit', weight: 1.2 },
  capex: { name: 'Spending on buildings & equipment', weight: 1.4 },
  rnd: { name: 'R&D spending', weight: 1.2 },
  operatingIncome: { name: 'Operating profit', weight: 0.8 },
  freeCashFlow: { name: 'Free cash flow', weight: 0.8 },
  buybacks: { name: 'Stock buybacks', weight: 0.7 },
  stockComp: { name: 'Stock-based pay', weight: 0.6 },
  dividends: { name: 'Dividends', weight: 0.5 },
  sga: { name: 'Sales & admin costs', weight: 0.5 },
}

/** "rose 25%", "more than doubled", "grew 7-fold", "fell 12%", "plunged 60%" */
function moved(ch) {
  if (ch >= 9) return `jumped ${Math.round(1 + ch).toLocaleString('en-US')}-fold`
  if (ch >= 2) return `grew ${Math.round(1 + ch)}-fold`
  if (ch >= 1) return 'more than doubled'
  if (ch >= 0.95) return 'nearly doubled'
  if (ch > 0.75) return `surged ${pct(ch)}`
  if (ch > 0) return `rose ${pct(ch)}`
  if (ch < -0.4) return `plunged ${pct(-ch)}`
  return `fell ${pct(-ch)}`
}

export function headline(company, year, prev, periodName, per100) {
  if (!year) return `No report for ${periodName} yet.`
  const m = year.metrics
  const val = (r, k) => r?.metrics[k]?.value ?? null
  const rev = val(year, 'revenue')
  const quarter = year.key.includes('-Q')
  const since = quarter ? ' from a year earlier' : ''

  // Per $100 of sales: the two numbers that best show what kind of business this is
  if (per100 && rev) {
    const part = (k) => m[k]?.value == null ? null : perHundred((Math.abs(m[k].value) / rev) * 100)
    const profit = part('netIncome'), built = part('capex')
    const kept = m.netIncome?.value < 0 ? `a ${profit} loss` : `${profit} profit`
    if (profit && built) return `Of every $100 in sales: ${kept}, ${built} on buildings & equipment.`
  }

  const ni = val(year, 'netIncome'), niBefore = val(prev, 'netIncome')
  const size = Math.max(Math.abs(rev ?? 0), 1)

  // 1. Turning points: profit to loss, or loss to profit
  if (ni != null && niBefore != null && Math.abs(ni) > size * 0.02) {
    if (ni < 0 && niBefore > 0) return `Swung to a ${money(-ni)} loss, after a ${money(niBefore)} profit${quarter ? ' a year earlier' : ''}.`
    if (ni > 0 && niBefore < 0) return `Back to a profit: ${money(ni)}, after a ${money(-niBefore)} loss${quarter ? ' a year earlier' : ''}.`
  }

  // No year to compare with: say what came in, and whether it made money
  if (!prev) {
    if (rev == null) return ''
    const result = ni == null ? '' : ni < 0 ? `, and lost ${money(-ni)}` : `, and kept ${money(ni)} as profit`
    return `${company.name} brought in ${money(rev)} in ${periodName}${result}.`
  }

  // 2. The change that matters most: size in dollars (against sales) times size in percent
  let best = null
  for (const [k, { weight }] of Object.entries(STORY)) {
    const cur = val(year, k), before = val(prev, k)
    if (cur == null || before == null || cur <= 0 || before <= 0) continue
    const score = weight * Math.sqrt((Math.abs(cur - before) / size) * Math.min(Math.abs(cur - before) / before, 5))
    if (!best || score > best.score) best = { k, cur, before, ch: (cur - before) / before, score }
  }

  // Losing money both years: the size of the loss is the story when it moved the most
  if (ni != null && niBefore != null && ni < 0 && niBefore < 0) {
    const score = 1.2 * Math.sqrt((Math.abs(ni - niBefore) / size) * Math.min(Math.abs(ni - niBefore) / Math.abs(niBefore), 5))
    if (!best || score > best.score) {
      const c = Math.abs(ni) / Math.abs(niBefore) - 1
      if (Math.abs(c) < 0.05) return `Still losing money: a ${money(-ni)} loss${since}.`
      return `The loss ${c > 0 ? 'widened' : 'narrowed'} to ${money(-ni)}${since}.`
    }
  }

  if (!best) return rev != null ? `${company.name} brought in ${money(rev)} in ${periodName}.` : ''
  const { name } = STORY[best.k]
  if (Math.abs(best.ch) < 0.03) return `${name} held steady at ${money(best.cur)}${since}.`
  if (best.ch <= -0.95) {
    const gone = ['netIncome', 'operatingIncome', 'freeCashFlow'].includes(best.k) ? 'nearly vanished' : 'nearly stopped'
    return `${name} ${gone}: ${money(best.cur)}, down from ${money(best.before)}${quarter ? ' a year earlier' : ''}.`
  }
  return `${name} ${moved(best.ch)} to ${money(best.cur)}${since}.`
}

/** "5.1×" or "12×": how many times bigger one amount is than another. */
const times = (r) => `${r >= 10 ? Math.round(r) : r.toFixed(1)}×`

/**
 * The duel's headline: one line comparing the two companies in the same period.
 * A profit against a loss is the story first; otherwise who brought in more, and by how much.
 * In the per-$100 view, how much of every $100 in sales each one kept as profit.
 */
export function duelHeadline(a, ya, b, yb, periodName, per100) {
  if (!ya) return `${a.name} has no report for ${periodName}.`
  if (!yb) return `${b.name} has no report for ${periodName}.`
  const val = (r, k) => r?.metrics[k]?.value ?? null
  const ra = val(ya, 'revenue'), rb = val(yb, 'revenue')
  const na = val(ya, 'netIncome'), nb = val(yb, 'netIncome')

  if (per100 && ra && rb && na != null && nb != null) {
    const kept = (co, n, r) => (n < 0 ? `${co.name} lost ${perHundred((-n / r) * 100)}` : `${co.name} kept ${perHundred((n / r) * 100)}`)
    return `Of every $100 in sales: ${kept(a, na, ra)}, ${kept(b, nb, rb)}.`
  }
  if (na != null && nb != null && (na < 0) !== (nb < 0)) {
    const [win, w, lose, l] = na >= 0 ? [a, na, b, nb] : [b, nb, a, na]
    return `${win.name} made a ${money(w)} profit, while ${lose.name} lost ${money(-l)}.`
  }
  if (ra && rb && ra > 0 && rb > 0) {
    const [big, x, small, y] = ra >= rb ? [a, ra, b, rb] : [b, rb, a, ra]
    const r = x / y
    if (r < 1.1) return `Neck and neck: ${a.name} brought in ${money(ra)}, ${b.name} ${money(rb)}.`
    if (r < 2) return `${big.name} brought in ${money(x)}, ${pct(r - 1)} more than ${small.name}’s ${money(y)}.`
    return `${big.name} brought in ${money(x)}, ${times(r)} ${small.name}’s ${money(y)}.`
  }
  return `${a.name} vs ${b.name}, ${periodName}.`
}
