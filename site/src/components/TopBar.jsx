import { useStore } from '../store'

/** Title plus the company picker: a row of square tiles (scrolls sideways on phones). */
export default function TopBar() {
  const index = useStore((s) => s.index)
  const ticker = useStore((s) => s.ticker)
  const setTicker = useStore((s) => s.setTicker)

  return (
    <header className="topbar">
      <div className="brand">
        <h1>Where Big Tech Spends</h1>
        <p>Follow the money through time. Tap a building to see what changed.</p>
      </div>
      <nav className="tiles" aria-label="Choose a company">
        {index?.companies.map((c) => (
          <button
            key={c.ticker}
            className={`tile ${c.ticker === ticker ? 'is-on' : ''}`}
            style={{ '--brand': c.style.accent, '--brand2': c.color }}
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
