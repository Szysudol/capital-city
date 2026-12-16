import { Component, lazy, memo, Suspense, useEffect, useState } from 'react'
import { periodsFor, useStore } from './store'
import { hasWebGL, useReducedMotion } from './lib/device'
import TopBar from './components/TopBar'
import TimeMachine from './components/TimeMachine'
import DetailPanel from './components/DetailPanel'
import Readout from './components/Readout'

// The 3D city is downloaded separately, after the page is already usable.
// memo: the 3D city reads what it needs from the store itself, so the page around it redrawing
// (night, the panel opening, the background tint) never redraws the whole city
const Scene = memo(lazy(() => import('./three/Scene')))

/** The site is a moving 3D city, so it only opens with motion allowed and 3D graphics available. */
export default function App() {
  const reduce = useReducedMotion()
  const [webgl] = useState(hasWebGL)
  if (reduce) return <MotionNotice />
  if (!webgl) return <Notice title="This browser can’t show the 3D city">
    <p>Capital City is drawn in 3D, which needs WebGL graphics. They’re turned off or not supported in this browser.</p>
    <p>Try the latest Chrome, Safari, Edge or Firefox.</p>
  </Notice>
  return <Site />
}

function Site() {
  useStartup()
  useShareableUrl()
  const panelOpen = useStore((s) => s.panelOpen)
  const night = useStore((s) => s.night)
  const tint = useStore((s) => s.index?.companies.find((c) => c.ticker === s.ticker)?.style.accent ?? '#888888')

  return (
    // The background takes on a faint wash of the company's colour.
    <div className={`app ${panelOpen ? 'panel-open' : ''} ${night ? 'is-night' : ''}`} style={{ '--tint': tint }}>
      <main className="stage">
        <ErrorBoundary fallback={<p className="stage-loading">Something went wrong drawing the city. Please reload the page.</p>}>
          <Suspense fallback={<p className="stage-loading">Building the city…</p>}>
            <Scene />
          </Suspense>
        </ErrorBoundary>
      </main>
      <TopBar />
      <Readout />
      <DetailPanel />
      <TimeMachine />
    </div>
  )
}

/** Load the data. Open on the company/year in the link if there is one;
 *  otherwise open on the latest quarter, paused (Play runs it from the first one). */
function useStartup() {
  useEffect(() => {
    const s = useStore.getState()
    s.loadIndex().then((index) => {
      const params = new URLSearchParams(location.search)
      const linked = params.get('y') ?? ''
      const ticker = index.companies.some((c) => c.ticker === params.get('c')) ? params.get('c') : s.ticker
      // quarter by quarter unless the link names a year (or the company has no quarterly reports)
      const hasQuarters = periodsFor(index, ticker, 'quarterly').length > 0
      const linkedYear = periodsFor(index, ticker, 'annual').includes(linked)
      const mode = hasQuarters && !linkedYear ? 'quarterly' : 'annual'
      const periods = periodsFor(index, ticker, mode)
      s.setTicker(ticker)
      useStore.setState({ mode, per100: params.get('v') === '100', night: params.get('t') === 'night' })
      const vs = params.get('vs')
      if (vs && vs !== ticker && index.companies.some((c) => c.ticker === vs)) s.setRival(vs) // a shared duel
      if (periods.includes(linked)) {
        s.setPeriod(linked)
      } else {
        s.setPeriod(periods.at(-1)) // the latest quarter, standing still; Play goes back to the start
      }
    })
  }, [])
}

/** Keep ?c=NVDA&y=2024 (plus &v=100 in the per-$100 view, &vs=INTC in a duel, &t=night at night) in the address bar so any view can be shared as a link.
 *  It listens to the store directly, so a new quarter doesn't re-render the whole page (and the whole city with it). */
function useShareableUrl() {
  useEffect(() => {
    let last = ''
    const sync = ({ ticker, period, per100, rival, night }) => {
      const url = period ? `?c=${ticker}&y=${period}${per100 ? '&v=100' : ''}${rival ? `&vs=${rival}` : ''}${night ? '&t=night' : ''}` : ''
      if (url && url !== last) { last = url; history.replaceState(null, '', url) }
    }
    sync(useStore.getState())
    return useStore.subscribe(sync)
  }, [])
}

/** If the 3D city crashes for any reason, say so instead of leaving a blank screen. */
class ErrorBoundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() { return this.state.failed ? this.props.fallback : this.props.children }
}

/** A plain page in place of the site, with a short explanation. */
function Notice({ title, children }) {
  return (
    <main className="notice">
      <div className="notice-card">
        <p className="notice-brand">Capital <em>City</em></p>
        <h2>{title}</h2>
        {children}
      </div>
    </main>
  )
}

function MotionNotice() {
  return (
    <Notice title="Please turn off reduced motion">
      <p>Capital City is a moving 3D city, and your device is set to reduce motion, so it can’t run here.</p>
      <p>To explore it, turn that setting off. This page opens by itself as soon as you do.</p>
      <ul>
        <li><b>iPhone or iPad:</b> Settings › Accessibility › Motion › Reduce Motion</li>
        <li><b>Android:</b> Settings › Accessibility › Remove animations</li>
        <li><b>Mac:</b> System Settings › Accessibility › Display › Reduce motion</li>
        <li><b>Windows:</b> Settings › Accessibility › Visual effects › Animation effects (turn on)</li>
      </ul>
    </Notice>
  )
}
