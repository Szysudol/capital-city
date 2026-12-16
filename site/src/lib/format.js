// Small helpers for showing numbers and dates.

export function money(v) {
  if (v == null) return '—'
  const a = Math.abs(v)
  const sign = v < 0 ? '−' : ''
  if (a >= 1e12) return `${sign}$${(a / 1e12).toFixed(2)}T`
  if (a >= 1e9) return `${sign}$${(a / 1e9).toFixed(a >= 1e11 ? 0 : 1)}B`
  if (a >= 1e6) return `${sign}$${(a / 1e6).toFixed(0)}M`
  return `${sign}$${a.toLocaleString('en-US')}`
}

/** An amount out of every $100 of sales: "$35", "$4.2", "$0.04" (tiny amounts keep two decimals, so they don't read as $0.0). */
export function perHundred(v) {
  if (v == null) return '—'
  const a = Math.abs(v)
  if (a === 0) return '$0'
  if (a < 0.005) return `${v < 0 ? '−' : ''}<$0.01`
  return `${v < 0 ? '−' : ''}$${a.toFixed(a < 0.1 ? 2 : a < 10 ? 1 : 0)}`
}

/** Change from prev to cur as a fraction (0.25 = +25%), or null if not comparable
 *  (missing, zero, or flipped between plus and minus, where a percent means nothing). */
export function change(cur, prev) {
  if (cur == null || prev == null || prev === 0 || cur * prev < 0) return null
  return (cur - prev) / Math.abs(prev)
}

/** A change as a percent ("+25%", "−8.3%"); a rise to 10 times or more reads as a multiple ("120×") instead of "+11900%". */
export function pct(f, signed = false) {
  if (f == null) return '—'
  if (f >= 9) return `${Math.round(1 + f).toLocaleString('en-US')}×`
  const s = (f * 100).toFixed(Math.abs(f) < 0.1 ? 1 : 0)
  return `${signed && f > 0 ? '+' : ''}${s.replace('-', '−')}%`
}

export function monthYear(iso) {
  if (!iso) return ''
  return new Date(iso + 'T00:00:00Z').toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' })
}

/** Link to the filing on SEC EDGAR, from its accession number. */
export function filingUrl(cik, accn) {
  return `https://www.sec.gov/Archives/edgar/data/${cik}/${accn.replaceAll('-', '')}/${accn}-index.htm`
}
