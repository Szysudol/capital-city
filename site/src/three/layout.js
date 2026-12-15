// Where everything stands in the city, plus a small shared notebook ("live")
// where each building writes its current animated size every frame, so the
// coins and the stacks can follow the buildings as they move.

import { STREETS } from '../theme'

export const SPACING = 1.45     // distance between buildings
export const STREET_GAP = 3.6   // distance between the two streets
export const MAX_HEIGHT = 5     // height of the company's largest number ever
export const CITY_W = 7 * SPACING + 1.2
export const CITY_D = STREET_GAP + 2.6

/** The lot (x, z) where a metric's building normally stands. */
export function lot(metric) {
  for (let row = 0; row < STREETS.length; row++) {
    const s = STREETS[row]
    const i = s.metrics.indexOf(metric)
    if (i >= 0) return [(i - (s.metrics.length - 1) / 2) * SPACING, (row - 0.5) * STREET_GAP]
  }
  return [0, 0]
}

// "Stack it up": the pieces of revenue (and of operating cash) fly over and
// stack up next to the tower they come out of, bottom to top in this order.
// Revenue = cost of revenue + R&D + sales & admin + other costs + operating profit.
export const STACKS = [
  { anchor: 'revenue', parts: ['costOfRevenue', 'rnd', 'sga', 'otherOperating', 'operatingIncome'] },
  { anchor: 'operatingCashFlow', parts: ['capex', 'buybacks', 'dividends', 'acquisitions'] },
]

export function stackOf(metric) {
  return STACKS.find((s) => s.parts.includes(metric)) ?? null
}

/** Where a stacked piece stands: right next to its anchor tower. */
export function stackSpot(metric) {
  const s = stackOf(metric)
  const [x, z] = lot(s.anchor)
  return [x + SPACING * 0.72, z]
}

/** metric -> { h, x, y, z }: each building's current animated height and position. */
export const live = {}
