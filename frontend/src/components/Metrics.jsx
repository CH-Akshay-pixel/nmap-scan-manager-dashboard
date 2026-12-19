import { useId } from "react"
import { Layers3, Monitor, Network, Radar } from "lucide-react"
import { serviceName } from "../api"

// Decorative contour lines. The cards show counts, never invented trend data.
function Contours({ index }) {
  const id = useId()
  return (
    <svg aria-hidden className="contours" viewBox="0 0 160 92" preserveAspectRatio="none">
      <defs>
        <linearGradient id={id}>
          <stop stopColor="currentColor" stopOpacity="0" />
          <stop offset="0.65" stopColor="currentColor" stopOpacity="0.65" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0.28" />
        </linearGradient>
      </defs>
      <g stroke={`url(#${id})`} strokeWidth="0.85" fill="none">
        {Array.from({ length: 19 }, (_, i) => {
          const shift = [0, 28, -16, 10][index]
          return <path key={i} d={`M -5 ${80 + i} C ${45 + shift} ${82 - i * 5} ${55 + shift} ${-34 + i * 9} 104 ${49 + i * 1.6} S 142 ${36 - i * 2} 176 ${10 + i * 4}`} />
        })}
      </g>
    </svg>
  )
}

export default function Metrics({ stats }) {
  const data = [
    ["Total scans", stats.total_scans, Radar, "#a78bfa"],
    ["Active hosts found", stats.unique_hosts, Monitor, "#49d7be"],
    ["Open ports", stats.open_ports, Network, "#64afff"],
    ["Most common service", serviceName(stats.most_common_service), Layers3, "#ffb465"],
  ]
  return (
    <section className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-5" aria-label="All scan totals">
      {data.map(([label, value, Icon, color], index) => (
        <article key={label} className="panel metric" style={{ "--tint": color }}>
          <div className="flex items-center gap-2.5 font-medium text-muted">
            <span className="iconbox"><Icon size={18} /></span>{label}
          </div>
          <strong className="relative z-10 block truncate" title={String(value)}>{value}</strong>
          <Contours index={index} />
        </article>
      ))}
    </section>
  )
}
