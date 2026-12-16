// Where everything stands in the city, plus a small shared notebook ("live")
// where each building writes its current animated size every frame, so the
// camera can fly to it.

import { STREETS } from '../theme'
import { HILL_TOP } from './hill'

export const STREET_GAP = 3.6   // distance between the two streets
export const MAX_HEIGHT = 6.4   // height of the company's largest number ever
export const HILL = 0.3         // the towers stand on a low hill this high

// Each row fills the top of the hill from edge to edge: towers from the left
// edge, then the row's plaque at the right edge. A row with fewer towers spaces
// them further apart, so both rows are the same length and both plaques line up.
export const LOT = 1.32                       // the coloured block under each tower
export const SIGN_W = 2.2, SIGN_D = 1.35      // the plaque's face (along the row, across it)
export const SIGN_RIM = 0.16                  // the stone rim round the face
const EDGE = 0.2                              // kept clear at the hill's edge
const SIGN_GAP = 0.22                         // between the last tower's block and the plaque
/** Where each row's plaque lies (x of its centre). */
export const SIGN_X = HILL_TOP[0] - EDGE - (SIGN_W + SIGN_RIM) / 2
const FIRST = -HILL_TOP[0] + EDGE + LOT / 2
const LAST = SIGN_X - (SIGN_W + SIGN_RIM) / 2 - SIGN_GAP - LOT / 2

/** The lot (x, z) where a metric's building normally stands. */
export function lot(metric) {
  for (let row = 0; row < STREETS.length; row++) {
    const s = STREETS[row]
    const i = s.metrics.indexOf(metric)
    if (i >= 0) return [FIRST + (i * (LAST - FIRST)) / Math.max(s.metrics.length - 1, 1), (row - 0.5) * STREET_GAP]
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

/** When something that casts a shadow last moved (a tower growing, the sun following the view), in ms. */
export const motion = { last: 0 }
