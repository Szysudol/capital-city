// The app's shared state: which company and period are selected, year or
// quarter view, whether the time machine is playing, and which building is
// selected. The 3D city and the 2D panels both read from here, so they stay in sync.

import { create } from 'zustand'
import { useMemo } from 'react'
import { districtOf } from './theme'

const base = import.meta.env.BASE_URL
const getJSON = (path) => fetch(`${base}data/${path}`).then((r) => r.json())

export const useStore = create((set, get) => ({
  index: null,          // data/index.json: companies, periods, metric labels
  companies: {},        // ticker -> company file
  insights: {},         // "NVDA-annual" -> automatic explanations
  written: null,        // hand-written context
  ticker: 'NVDA',
  mode: 'annual',       // 'annual' or 'quarterly'
  period: null,         // "2024" or "2024-Q3"
  playing: false,
  selected: null,       // metric id of the selected building
  hovered: null,
  sheetOpen: false,     // phone only: is the details sheet pulled up?
  panelOpen: typeof window !== 'undefined' && window.innerWidth >= 1280, // desktop: numbers panel
  speed: 1,             // time machine speed: 1, 2 or 4
  traveling: false,     // true while the camera flies to another district

  setSpeed: (speed) => set({ speed }),
  setPanelOpen: (panelOpen) => set({ panelOpen }),

  setTicker: (ticker) => {
    const { index, ticker: old } = get()
    const away = index && districtFor(index, ticker) !== districtFor(index, old)
    set({ ticker, selected: null, traveling: !!away })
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
    const { index, period, mode: old } = get()
    if (!index || mode === old) return
    const list = index.periods[mode]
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
  loadCompany: async (ticker) => {
    if (!get().companies[ticker]) {
      const data = await getJSON(`companies/${ticker}.json`)
      set((s) => ({ companies: { ...s.companies, [ticker]: data } }))
    }
    if (get().selected) get().loadInsights()
  },
  /** Explanations are only downloaded once someone opens a building's details. */
  loadInsights: async () => {
    const { ticker, mode, insights, written } = get()
    const key = `${ticker}-${mode}`
    if (!written) getJSON('written.json').then((w) => set({ written: w }))
    if (insights[key]) return
    const data = await getJSON(`insights/${key}.json`)
    set((s) => ({ insights: { ...s.insights, [key]: data } }))
  },
}))

/** The district a company's towers stand in. */
export const districtFor = (index, ticker) => districtOf(index?.companies.find((c) => c.ticker === ticker)?.category)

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
  return useMemo(() => {
    const list = company?.[mode] ?? []
    const year = list.find((y) => y.key === period) ?? null
    const prev = list.find((y) => y.key === yearEarlier(period)) ?? null
    // One height scale per company and view (its largest number ever), so the
    // buildings grow and shrink honestly as you move through time.
    let max = 0
    for (const y of list) for (const m of Object.values(y.metrics)) if (m.value != null) max = Math.max(max, Math.abs(m.value))
    return { company, year, prev, max, list, meta: style, mode }
  }, [company, period, mode, style])
}

export const value = (year, metric) => year?.metrics?.[metric]?.value ?? null
