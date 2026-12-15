// A simple 2D version of the city, made of plain HTML bars. Shown while the 3D
// city loads, and instead of it on devices without 3D graphics (WebGL).

import { METRIC_INFO, STREETS } from '../theme'
import { money, perHundred } from '../lib/format'
import { shown, useCompanyYear, useStore } from '../store'
import Icon from './Icon'

export default function Fallback2D() {
  const { year, max, meta, per100 } = useCompanyYear()
  const selected = useStore((s) => s.selected)
  const select = useStore((s) => s.select)
  const color = meta?.style.facade ?? '#ccc'

  return (
    <div className="flat-city">
      {STREETS.map((street) => (
        <div key={street.id} className="flat-street">
          <div className="flat-row">
            {street.metrics.map((m) => {
              const v = shown(year, m, per100)
              const h = v == null || !max ? 0 : Math.max((Math.abs(v) / max) * 100, 2)
              return (
                <button key={m} className={`flat-bldg ${selected === m ? 'is-on' : ''}`} onClick={() => select(selected === m ? null : m)}>
                  <span className="flat-val">{per100 ? perHundred(v) : money(v)}</span>
                  <span className="flat-bar" style={{ height: `${h}%`, background: v < 0 ? 'var(--loss)' : color, borderTopColor: meta?.style.accent }} />
                  <Icon metric={m} size={14} />
                  <span className="flat-name">{METRIC_INFO[m].name}</span>
                </button>
              )
            })}
          </div>
          <div className="street-name">{street.title}</div>
        </div>
      ))}
    </div>
  )
}
