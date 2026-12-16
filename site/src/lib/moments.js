// A company's biggest moments, picked only from its numbers, shown as small
// markers on the timeline that jump straight there:
//   - its biggest jump in sales against a year earlier,
//   - its record profit,
//   - its biggest loss (if it ever lost money).
// Two that land on the same period share one marker.

import { money, pct } from './format'

const val = (row, k) => row?.metrics?.[k]?.value ?? null

/** [{ key, labels: ['Biggest sales jump: +122%', ...] }] in time order. */
export function moments(list) {
  if (!list?.length) return []
  const byKey = new Map(list.map((y) => [y.key, y]))
  const earlier = (key) => byKey.get(key.includes('-Q') ? `${Number(key.slice(0, 4)) - 1}${key.slice(4)}` : String(Number(key) - 1))
  let jump = null, best = null, worst = null
  for (const y of list) {
    const rev = val(y, 'revenue'), before = val(earlier(y.key), 'revenue')
    if (rev != null && before > 0) {
      const ch = rev / before - 1
      if (ch > 0.15 && (!jump || ch > jump.ch)) jump = { key: y.key, ch }
    }
    const ni = val(y, 'netIncome')
    if (ni != null && ni > 0 && (!best || ni > best.ni)) best = { key: y.key, ni }
    if (ni != null && ni < 0 && (!worst || ni < worst.ni)) worst = { key: y.key, ni }
  }
  const found = []
  if (jump) found.push({ key: jump.key, kind: 'jump', label: `Biggest sales jump: ${pct(jump.ch, true)}` })
  if (best) found.push({ key: best.key, kind: 'record', label: `Record profit: ${money(best.ni)}` })
  if (worst) found.push({ key: worst.key, kind: 'loss', label: `Biggest loss: ${money(-worst.ni)}` })
  const merged = new Map()
  for (const m of found) {
    const at = merged.get(m.key) ?? { key: m.key, kinds: [], labels: [] }
    at.kinds.push(m.kind); at.labels.push(m.label)
    merged.set(m.key, at)
  }
  return [...merged.values()].sort((a, b) => (a.key < b.key ? -1 : 1))
}
