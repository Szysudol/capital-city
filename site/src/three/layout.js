// Where everything stands in the city, plus a small shared notebook ("live")
// where each building writes its current animated size every frame, so the
// camera can fly to it.

import { STREETS } from '../theme'

export const SPACING = 1.45     // distance between buildings
export const STREET_GAP = 3.6   // distance between the two streets
export const MAX_HEIGHT = 6.4   // height of the company's largest number ever
export const HILL = 0.3         // the towers stand on a low hill this high
export const ROW_SHIFT = -0.85  // the rows sit a little left of centre, leaving room for the row signs at their right-hand ends
export const CITY_W = 7 * SPACING + 1.2
export const CITY_D = STREET_GAP + 2.6

/** The lot (x, z) where a metric's building normally stands. */
export function lot(metric) {
  for (let row = 0; row < STREETS.length; row++) {
    const s = STREETS[row]
    const i = s.metrics.indexOf(metric)
    if (i >= 0) return [(i - (s.metrics.length - 1) / 2) * SPACING + ROW_SHIFT, (row - 0.5) * STREET_GAP]
  }
  return [0, 0]
}

/** metric -> { h, x, y, z }: each tower's current animated height and position. */
export const live = {}

/** Where the current district's towers stand (its centre); live positions include it. */
export const origin = { x: 0, z: 0 }

/** The direction the camera looks from at the start, on wide and tall screens. */
export const HOME_DIR = { wide: [5, 4.6, 10], portrait: [-5.5, 5.2, 10] }

/** The turn that makes flags and signs face that starting camera (the city is turned on tall screens). */
export const facingFor = (portrait) =>
  portrait ? Math.atan2(HOME_DIR.portrait[0], HOME_DIR.portrait[2]) + Math.PI / 2 : Math.atan2(HOME_DIR.wide[0], HOME_DIR.wide[2])
