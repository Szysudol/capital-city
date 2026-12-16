// The app's shared state: which company and period are selected, year or
// quarter view, whether the time machine is playing, and which building is
// selected. The 3D city and the 2D panels both read from here, so they stay in sync.

import { create } from 'zustand'
import { useMemo } from 'react'
import { districtOf } from './theme'

const base = import.meta.env.BASE_URL
const getJSON = (path) => fetch(`${base}data/${path}`).then((r) => r.json())

const loading = {} // ticker -> its download in progress

export const useStore = create((set, get) => ({
  index: null,          // data/index.json: companies, periods, metric labels
  companies: {},        // ticker -> company file
  insights: {},         // "NVDA-annual" -> automatic explanations
  ticker: 'GOOGL',         // first visit: Alphabet, in Downtown Bay
  mode: 'annual',       // 'annual' or 'quarterly'
  period: null,         // "2024" or "2024-Q3"
  playing: false,
  selected: null,       // metric id of the selected building
  hovered: null,
  sheetOpen: false,     // phone only: is the details sheet pulled up?
  panelOpen: false,     // desktop: numbers panel (closed until the visitor opens it or taps a tower)
  speed: 1,             // time machine speed: 1, 2 or 4
  traveling: false,     // true while the camera flies to another district
  per100: false,        // show every tower per $100 of sales (so companies can be compared) instead of in dollars
  night: false,         // day or night in the city (a button in the dock)
  rival: null,          // the duel: a second company whose towers stand beside this one's, on the same scale

  setSpeed: (speed) => set({ speed }),
  setPer100: (per100) => set({ per100 }),
  setPanelOpen: (panelOpen) => set({ panelOpen }),
  setNight: (night) => set({ night }),
  setRival: (rival) => {
    set({ rival: rival && rival !== get().ticker ? rival : null })
    if (rival) get().loadCompany(rival, true)
  },

  setTicker: (ticker) => {
    const { index, ticker: old, period } = get()
    let { mode } = get()
    const away = index && districtFor(index, ticker) !== districtFor(index, old)
    // Stay on the same year if this company reported it; otherwise the closest one it did.
    if (index && !periodsFor(index, ticker, mode).length) mode = 'annual' // e.g. no quarterly reports yet
    const next = index ? closestPeriod(periodsFor(index, ticker, mode), mode === get().mode ? period : period?.slice(0, 4)) : period
    set({ ticker, mode, period: next, selected: null, traveling: !!away, rival: get().rival === ticker ? null : get().rival })
    get().loadCompany(ticker)
  },
  setTraveling: (traveling) => set({ traveling }),
  setPeriod: (period) => set({ period }),
  setPlaying: (playing) => set({ playing }),
  select: (selected) => {
    set({ selected, sheetOpen: selected ? true : get().sheetOpen, panelOpen: selected ? true : get().panelOpen })
    if (selected) get().loadInsights()
  },
  hover: (hovered) => set({ hovered }),
  setSheetOpen: (sheetOpen) => set({ sheetOpen }),

  /** Switch between year and quarter view, keeping roughly the same point in time. */
  setMode: (mode) => {
    const { index, period, mode: old, ticker } = get()
    if (!index || mode === old) return
    const list = periodsFor(index, ticker, mode)
    if (!list.length) return
    let next
    if (mode === 'quarterly') next = list.filter((k) => k.startsWith(period)).at(-1)
    else next = period?.slice(0, 4)
    set({ mode, period: list.includes(next) ? next : list.at(-1) })
    get().loadInsights()
  },

  loadIndex: async () => {
    const index = await getJSON('index.json')
    set({ index })
    return index
  },
  /** Download a company's numbers (once; asking again while it downloads reuses the same download). */
  loadCompany: async (ticker, only) => {
    if (!get().companies[ticker]) {
      loading[ticker] ??= getJSON(`companies/${ticker}.json`).then((data) => set((s) => ({ companies: { ...s.companies, [ticker]: data } })))
      await loading[ticker]
    }
    if (!only && get().selected) get().loadInsights()
  },
  /** Explanations are only downloaded once someone opens a building's details. */
  loadInsights: async () => {
    const { ticker, mode, insights } = get()
    const key = `${ticker}-${mode}`
    if (insights[key]) return
    const data = await getJSON(`insights/${key}.json`)
    set((s) => ({ insights: { ...s.insights, [key]: data } }))
  },
}))

/** The district a company's towers stand in. */
export const districtFor = (index, ticker) => districtOf(index?.companies.find((c) => c.ticker === ticker)?.category)

/** The years (or quarters) one company has numbers for, in order. */
export const periodsFor = (index, ticker, mode) =>
  index?.companies.find((c) => c.ticker === ticker)?.[mode] ?? index?.periods[mode] ?? []

/** The period itself if it's in the list, else the nearest one before it (or the first). */
export function closestPeriod(list, period) {
  if (!list.length || list.includes(period)) return period
  return list.filter((k) => k <= (period ?? '')).at(-1) ?? list[0]
}

/** Label for a period key: "2024" or "Q3 2024". */
export const periodLabel = (key) => (key?.includes('-Q') ? `Q${key.slice(-1)} ${key.slice(0, 4)}` : key ?? '')

/** The key one year earlier: "2024" -> "2023", "2024-Q3" -> "2023-Q3". */
export const yearEarlier = (key) => (key?.includes('-Q') ? `${Number(key.slice(0, 4)) - 1}${key.slice(4)}` : String(Number(key) - 1))

/** The selected company, its numbers for the selected period and a year earlier. */
export function useCompanyYear() {
  const ticker = useStore((s) => s.ticker)
  const period = useStore((s) => s.period)
  const mode = useStore((s) => s.mode)
  const company = useStore((s) => s.companies[ticker])
  const style = useStore((s) => s.index?.companies.find((c) => c.ticker === ticker))
  const per100 = useStore((s) => s.per100)
  return useMemo(() => {
    const list = company?.[mode] ?? []
    const year = list.find((y) => y.key === period) ?? null
    const prev = list.find((y) => y.key === yearEarlier(period)) ?? null
    // Dollars: one height scale per company and view (its largest number ever), so the
    // buildings grow and shrink honestly as you move through time.
    // Per $100 of sales: one scale for every company (sales = $100 = full height),
    // so towers can be compared between companies.
    let max = 0
    if (per100) max = 100
    else for (const y of list) for (const m of Object.values(y.metrics)) if (m.value != null) max = Math.max(max, Math.abs(m.value))
    return { company, year, prev, max, list, meta: style, mode, per100 }
  }, [company, period, mode, style, per100])
}

/** The duel's second company: its numbers for the same period (by the same name: each company's own fiscal year or quarter). */
export function useRival() {
  const rival = useStore((s) => s.rival)
  const period = useStore((s) => s.period)
  const mode = useStore((s) => s.mode)
  const company = useStore((s) => (rival ? s.companies[rival] : null))
  const meta = useStore((s) => (rival ? s.index?.companies.find((c) => c.ticker === rival) : null))
  return useMemo(() => {
    if (!rival || !company || !meta) return null
    const list = company[mode] ?? []
    let max = 0
    for (const y of list) for (const m of Object.values(y.metrics)) if (m.value != null) max = Math.max(max, Math.abs(m.value))
    return { ticker: rival, company, meta, year: list.find((y) => y.key === period) ?? null, max }
  }, [rival, company, meta, period, mode])
}

export const value = (year, metric) => year?.metrics?.[metric]?.value ?? null

/** A tower's number as shown: dollars, or dollars out of every $100 of sales. */
export function shown(year, metric, per100) {
  const v = value(year, metric)
  if (!per100 || v == null) return v
  const sales = value(year, 'revenue')
  return sales ? (v / sales) * 100 : null
}
