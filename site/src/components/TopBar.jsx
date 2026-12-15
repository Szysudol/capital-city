import { useStore } from '../store'

/** Title plus the company picker (a row of chips that scrolls sideways on phones). */
export default function TopBar() {
  const index = useStore((s) => s.index)
  const ticker = useStore((s) => s.ticker)
  const setTicker = useStore((s) => s.setTicker)

  return (
    <header className="topbar">
      <div className="brand">
        <h1>Where Big Tech Spends</h1>
        <p>Follow the money, year by year. Tap a building.</p>
      </div>
      <nav className="chips" aria-label="Choose a company">
        {index?.companies.map((c) => (
          <button
            key={c.ticker}
            className={`chip ${c.ticker === ticker ? 'is-on' : ''}`}
            style={{ '--chip': c.color }}
            onClick={() => setTicker(c.ticker)}
            aria-pressed={c.ticker === ticker}
          >
            {c.name}
          </button>
        ))}
      </nav>
    </header>
  )
}
