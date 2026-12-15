import { useStore } from '../store'

/** Title plus the company picker: a row of tiles (scrolls sideways on phones). */
export default function TopBar() {
  const index = useStore((s) => s.index)
  const ticker = useStore((s) => s.ticker)
  const setTicker = useStore((s) => s.setTicker)

  return (
    <header className="topbar">
      <div className="brand">
        <h1>Dollar <em>Skyline</em></h1>
        <p className="kicker">Where Big Tech Spends</p>
        <p className="tagline"><span className="coin" aria-hidden="true">$</span> Every tower is a pile of money. The taller it is, the more dollars.</p>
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
