import { METRIC_INFO } from '../theme'

/** The line-drawing icon for a metric (same drawing as on the rooftop signs). */
export default function Icon({ metric, size = 18, color = 'currentColor' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8"
         strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={METRIC_INFO[metric].icon} />
    </svg>
  )
}
