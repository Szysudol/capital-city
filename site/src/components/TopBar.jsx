import { useStore } from '../store'

/** Title plus the company picker: a row of tiles (scrolls sideways on phones). */
export default function TopBar() {
  const index = useStore((s) => s.index)
  const ticker = useStore((s) => s.ticker)
  const setTicker = useStore((s) => s.setTicker)

  return (
    <header className="topbar">
      <div className="brand">
        <h1>Where Big Tech <em>Spends</em></h1>
        <p>Every building is a pile of money. Press play to watch it change, or tap one to see why.</p>
      </div>
      <nav className="tiles" aria-label="Choose a company">
        {index?.companies.map((c, n) => (
          <button
            key={c.ticker}
            className={`tile ${c.ticker === ticker ? 'is-on' : ''}`}
            style={{ '--brand': c.style.accent, '--n': n }}
            onClick={() => setTicker(c.ticker)}
            aria-pressed={c.ticker === ticker}
          >
            <span className="tile-mark" aria-hidden="true">
              {(c.style.windows.length > 1 ? c.style.windows : [c.style.facade, c.style.accent]).map((col, i) => (
                <i key={i} style={{ background: col }} />
              ))}
            </span>
            <span className="tile-name">{c.name}</span>
            <span className="tile-ticker">{c.ticker}</span>
          </button>
        ))}
      </nav>
    </header>
  )
}
