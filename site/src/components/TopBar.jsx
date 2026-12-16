import { useEffect, useRef, useState } from 'react'
import { districtFor, useStore } from '../store'
import { DISTRICTS } from '../theme'

const icon = (d) => `${import.meta.env.BASE_URL}icons/${d.id}.svg`

/** For a row that scrolls sideways: fade only the edge that has more buttons past it (data-more="left", "right",
 *  "both" or nothing), and let a mouse wheel scroll it sideways too. */
function useSideScroll(deps) {
  const ref = useRef()
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const update = () => {
      const left = el.scrollLeft > 2, right = el.scrollLeft + el.clientWidth < el.scrollWidth - 2
      el.dataset.more = left && right ? 'both' : left ? 'left' : right ? 'right' : ''
    }
    const wheel = (e) => {
      if (el.scrollWidth <= el.clientWidth + 2 || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return
      e.preventDefault()
      el.scrollLeft += e.deltaY
    }
    update()
    el.addEventListener('scroll', update, { passive: true })
    el.addEventListener('wheel', wheel, { passive: false })
    const ro = new ResizeObserver(update)
    ro.observe(el)
    for (const c of el.children) ro.observe(c)
    return () => { el.removeEventListener('scroll', update); el.removeEventListener('wheel', wheel); ro.disconnect() }
  }, deps) // eslint-disable-line react-hooks/exhaustive-deps
  return ref
}

/** Title, the four districts (each one a kind of company), and the companies in the one you are in (rows scroll sideways on phones). */
/** Every company's mark is two bars: its two logo colours (Microsoft's and Google's first two), or its building and
 *  accent colour. A near-white bar would vanish on the white button, so it becomes a mid grey. */
function twoBars({ windows, facade, accent }) {
  const pair = windows.length > 1 ? windows.slice(0, 2) : [facade, accent]
  return pair.map((hex) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b > 205 ? '#a3a8b0' : hex
  })
}

export default function TopBar() {
  const index = useStore((s) => s.index)
  const ticker = useStore((s) => s.ticker)
  const setTicker = useStore((s) => s.setTicker)
  // start downloading a company's numbers as soon as a finger or pointer lands on its button, so the switch doesn't wait
  const preload = (t) => () => useStore.getState().loadCompany(t, true)
  const here = index ? districtFor(index, ticker) : DISTRICTS[0]
  // each neighborhood's companies, A to Z by name (not ticker)
  const inDistrict = (d) => index?.companies.filter((c) => c.category === d.category).sort((a, b) => a.name.localeCompare(b.name)) ?? []
  // a card naming the neighborhood you're flying to, shown for the length of the flight
  const [arriving, setArriving] = useState(null)
  const hoodRow = useSideScroll([index])
  const companyRow = useSideScroll([index, here?.id])
  // bring the chosen company's button into view if it's scrolled off the edge
  useEffect(() => {
    companyRow.current?.querySelector('.tile.is-on')?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' })
  }, [ticker, companyRow])
  useEffect(() => {
    if (!arriving) return
    const id = setTimeout(() => setArriving(null), 2600)
    return () => clearTimeout(id)
  }, [arriving])

  return (
    <header className="topbar">
      <div className="brand">
        <h1>Capital <em>City</em></h1>
        <p className="kicker">Big Tech’s finances, floor by floor</p>
        <p className="credit-top"><a href="https://www.linkedin.com/in/szymonpsudol/" target="_blank" rel="noopener noreferrer" title="Szymon Sudol on LinkedIn">Made by Szymon Sudol</a></p>
        <p className="tagline"><svg className="bills" width="30" height="24" viewBox="0 0 30 24" aria-hidden="true">
          {/* a little stack of green dollar bills */}
          <rect x="5" y="1.5" width="23" height="12" rx="2" fill="#1f7a43" stroke="#0f4f2a" strokeWidth="1" transform="rotate(-8 16 7.5)" />
          <rect x="3.5" y="6" width="23" height="12" rx="2" fill="#2a9150" stroke="#0f4f2a" strokeWidth="1" transform="rotate(-3 15 12)" />
          <rect x="2" y="10" width="23" height="12" rx="2" fill="#38a862" stroke="#0f4f2a" strokeWidth="1" />
          <rect x="4" y="12" width="19" height="8" rx="1.2" fill="none" stroke="#bfe8cb" strokeWidth="0.8" opacity="0.7" />
          <circle cx="13.5" cy="16" r="3.4" fill="#d9f2df" />
          <text x="13.5" y="18.4" textAnchor="middle" fontSize="6.6" fontWeight="700" fill="#1a6b3a" fontFamily="system-ui, sans-serif">$</text>
        </svg> <span>Every tower is a pile of money: the taller, the more dollars. <b>Tap any tower</b> to see what it means and why it changed.</span></p>
      </div>
      <div className="hoods">
      <p className="row-title" id="hoods-title">Neighborhoods <span>· one for each category of company</span></p>
      <nav className="districts" ref={hoodRow} aria-labelledby="hoods-title">
        {DISTRICTS.map((d) => {
          const list = inDistrict(d)
          return (
            <button
              key={d.id}
              className={`district ${d.id === here.id ? 'is-on' : ''}`}
              data-d={d.id}
              style={{ '--d': d.color }}
              disabled={!list.length}
              onClick={() => { if (d.id !== here.id) { setTicker(list[0].ticker); setArriving({ d, at: Date.now() }) } }}
              onPointerEnter={list.length ? preload(list[0].ticker) : undefined}
              onPointerDown={list.length ? preload(list[0].ticker) : undefined}
              aria-pressed={d.id === here.id}
              title={list.length ? `Fly to ${d.name}: ${d.label}` : 'Companies coming soon'}
            >
              <img className="district-icon" src={icon(d)} alt="" width="30" height="30" />
              <span className="district-text">
                <span className="district-name">{d.name}</span>
                <span className="district-label">{list.length ? d.label : `${d.label} · soon`}</span>
              </span>
            </button>
          )
        })}
      </nav>
      </div>
      {arriving && (
        <div className="arrive" data-d={arriving.d.id} key={arriving.at} style={{ '--d': arriving.d.color }} aria-live="polite">
          <img src={icon(arriving.d)} alt="" width="44" height="44" />
          <span>
            <small>Flying to</small>{' '}
            <b>{arriving.d.name}</b>{' '}
            <em>{arriving.d.label}</em>
          </span>
        </div>
      )}
      <div className="company-row">
      <p className="row-title" id="companies-title">Companies <span>· the ones you can choose here</span></p>
      <nav className="tiles" ref={companyRow} aria-labelledby="companies-title">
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
              {twoBars(c.style).map((col, i) => (
                <i key={i} style={{ background: col }} />
              ))}
            </span>
            <span className="tile-name">{c.name}</span>
            <span className="tile-ticker">{c.ticker}</span>
          </button>
        ))}
      </nav>
      </div>
    </header>
  )
}
