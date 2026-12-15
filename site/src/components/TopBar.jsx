import { districtFor, useStore } from '../store'
import { DISTRICTS } from '../theme'

/** Title, the four districts, and the companies in the one you are in (rows scroll sideways on phones). */
export default function TopBar() {
  const index = useStore((s) => s.index)
  const ticker = useStore((s) => s.ticker)
  const setTicker = useStore((s) => s.setTicker)
  // start downloading a company's numbers as soon as a finger or pointer lands on its button, so the switch doesn't wait
  const preload = (t) => () => useStore.getState().loadCompany(t, true)
  const here = index ? districtFor(index, ticker) : DISTRICTS[0]
  const inDistrict = (d) => index?.companies.filter((c) => c.category === d.category) ?? []

  return (
    <header className="topbar">
      <div className="brand">
        <h1>Dollar <em>Skyline</em></h1>
        <p className="kicker">Where Big Tech Spends</p>
        <p className="tagline"><span className="coin" aria-hidden="true">$</span> <span>Every tower is a pile of money: the taller, the more dollars. <b>Tap any tower</b> to see what it means and why it changed.</span></p>
      </div>
      <nav className="districts" aria-label="Choose a district">
        {DISTRICTS.map((d) => {
          const list = inDistrict(d)
          return (
            <button
              key={d.id}
              className={`district ${d.id === here.id ? 'is-on' : ''}`}
              disabled={!list.length}
              onClick={() => d.id !== here.id && setTicker(list[0].ticker)}
              onPointerEnter={list.length ? preload(list[0].ticker) : undefined}
              onPointerDown={list.length ? preload(list[0].ticker) : undefined}
              aria-pressed={d.id === here.id}
              title={list.length ? `Fly to ${d.name}` : 'Companies coming soon'}
            >
              <span className="district-name">{d.name}</span>
              <span className="district-label">{list.length ? d.label : `${d.label} · soon`}</span>
            </button>
          )
        })}
      </nav>
      <nav className="tiles" aria-label="Choose a company">
        {inDistrict(here).map((c, n) => (
          <button
            key={c.ticker}
            className={`tile ${c.ticker === ticker ? 'is-on' : ''}`}
            style={{ '--brand': c.style.accent, '--n': n }}
            onClick={() => setTicker(c.ticker)}
            onPointerEnter={preload(c.ticker)}
            onPointerDown={preload(c.ticker)}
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
