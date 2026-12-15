import { Component, lazy, Suspense, useEffect, useState } from 'react'
import { periodsFor, useStore } from './store'
import { hasWebGL } from './lib/device'
import TopBar from './components/TopBar'
import TimeMachine from './components/TimeMachine'
import DetailPanel from './components/DetailPanel'
import Fallback2D from './components/Fallback2D'
import Readout from './components/Readout'

// The 3D city is downloaded separately, after the page is already usable.
const Scene = lazy(() => import('./three/Scene'))

export default function App() {
  const [webgl] = useState(hasWebGL)
  useStartup()
  useShareableUrl()
  const panelOpen = useStore((s) => s.panelOpen)
  const tint = useStore((s) => s.index?.companies.find((c) => c.ticker === s.ticker)?.style.accent ?? '#888888')

  return (
    // The background takes on a faint wash of the company's colour.
    <div className={`app ${panelOpen ? 'panel-open' : ''}`} style={{ '--tint': tint }}>
      <main className="stage">
        {webgl ? (
          <ErrorBoundary fallback={<Fallback2D />}>
            <Suspense fallback={<Fallback2D />}>
              <Scene />
            </Suspense>
          </ErrorBoundary>
        ) : (
          <Fallback2D />
        )}
      </main>
      <TopBar />
      <Readout />
      <DetailPanel />
      <TimeMachine />
    </div>
  )
}

/** Load the data. Open on the company/year in the link if there is one;
 *  otherwise start at the first year and play through to today. */
function useStartup() {
  useEffect(() => {
    const s = useStore.getState()
    s.loadIndex().then((index) => {
      const params = new URLSearchParams(location.search)
      const linked = params.get('y') ?? ''
      const ticker = index.companies.some((c) => c.ticker === params.get('c')) ? params.get('c') : s.ticker
      const quarterly = linked.includes('-Q') && periodsFor(index, ticker, 'quarterly').length > 0
      const mode = quarterly ? 'quarterly' : 'annual'
      const periods = periodsFor(index, ticker, mode)
      s.setTicker(ticker)
      useStore.setState({ mode, per100: params.get('v') === '100' })
      if (periods.includes(linked)) {
        s.setPeriod(linked)
      } else {
        const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
        s.setPeriod(reduce ? periods.at(-1) : periods[0])
        if (!reduce) setTimeout(() => useStore.getState().setPlaying(true), 900)
      }
    })
  }, [])
}

/** Keep ?c=NVDA&y=2024 (plus &v=100 in the per-$100 view) in the address bar so any view can be shared as a link. */
function useShareableUrl() {
  const ticker = useStore((s) => s.ticker)
  const period = useStore((s) => s.period)
  const per100 = useStore((s) => s.per100)
  useEffect(() => {
    if (!period) return
    history.replaceState(null, '', `?c=${ticker}&y=${period}${per100 ? '&v=100' : ''}`)
  }, [ticker, period, per100])
}

/** If the 3D city crashes for any reason, show the 2D version instead. */
class ErrorBoundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() { return this.state.failed ? this.props.fallback : this.props.children }
}
