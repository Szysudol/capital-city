// The app's shared state: which company and year are selected, whether the
// time machine is playing, and which building is selected. Both the 3D city
// and the 2D panels read from here, so they always stay in sync.

import { create } from 'zustand'
import { useMemo } from 'react'

const base = import.meta.env.BASE_URL

export const useStore = create((set, get) => ({
  index: null,          // data/index.json: companies, periods, metric labels
  companies: {},        // ticker -> loaded company file
  ticker: 'NVDA',
  period: null,         // e.g. "2024"
  playing: false,
  selected: null,       // metric id of the selected building
  hovered: null,

  setTicker: (ticker) => { set({ ticker, selected: null }); get().loadCompany(ticker) },
  setPeriod: (period) => set({ period }),
  setPlaying: (playing) => set({ playing }),
  select: (selected) => set({ selected }),
  hover: (hovered) => set({ hovered }),

  loadIndex: async () => {
    const index = await fetch(`${base}data/index.json`).then((r) => r.json())
    set({ index })
    return index
  },
  loadCompany: async (ticker) => {
    if (get().companies[ticker]) return
    const data = await fetch(`${base}data/companies/${ticker}.json`).then((r) => r.json())
    set((s) => ({ companies: { ...s.companies, [ticker]: data } }))
  },
}))

/** The selected company, its numbers for the selected year and the year before. */
export function useCompanyYear() {
  const ticker = useStore((s) => s.ticker)
  const period = useStore((s) => s.period)
  const company = useStore((s) => s.companies[ticker])
  return useMemo(() => {
    const years = company?.annual ?? []
    const year = years.find((y) => y.key === period) ?? null
    const prev = years.find((y) => y.key === String(Number(period) - 1)) ?? null
    // One height scale per company (its largest number in any year), so the
    // buildings grow and shrink honestly as you move through time.
    let max = 0
    for (const y of years) for (const m of Object.values(y.metrics)) if (m.value != null) max = Math.max(max, Math.abs(m.value))
    return { company, year, prev, max }
  }, [company, period])
}

export const value = (year, metric) => year?.metrics?.[metric]?.value ?? null
