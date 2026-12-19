import { ChartNoAxesColumn, ChartPie } from "lucide-react"
import {
  BarChart, Bar, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell,
} from "recharts"
import { serviceName } from "../api"

const colors = ["#a18aff", "#4ed6be", "#67aaff", "#f9b563", "#f084aa", "#668093"]
const axis = { fill: "#98a2ba", fontSize: 12, fontFamily: "IBM Plex Mono" }
const tooltip = {
  contentStyle: { backgroundColor: "#212637", border: "1px solid #40475b", borderRadius: 9 },
  itemStyle: { color: "#edf0ff", fontSize: 13 },
}

function Ports({ data }) {
  return (
    <article className="panel chart">
      <div className="card-heading">
        <h2><ChartNoAxesColumn size={19} />Top open ports</h2>
        <span className="text-xs text-dim">By frequency</span>
      </div>
      {data.length ? (
        <div className="bars">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ left: 0, top: 8, right: 6, bottom: 0 }}>
              <defs>
                <linearGradient id="bars" x1="0" y1="0" x2="0" y2="1">
                  <stop stopColor="#aa92ff" /><stop offset="1" stopColor="#7052df" />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="#2a2e40" strokeDasharray="4 4" />
              <XAxis dataKey="name" interval={0} axisLine={false} tickLine={false} tickMargin={10} tick={axis} />
              <YAxis width={28} allowDecimals={false} axisLine={false} tickLine={false} tickMargin={10} tick={axis} />
              <Tooltip {...tooltip} cursor={{fill:"#ffffff05"}} labelFormatter={n => "Port " + n} />
              <Bar dataKey="count" name="Observations" fill="url(#bars)" radius={[5,5,0,0]} maxBarSize={46} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : <div className="chart-empty">No open ports recorded</div>}
    </article>
  )
}

function Services({ data, total }) {
  const visible = data.length > 6 ? [
    ...data.slice(0, 5), { name: "other", count: data.slice(5).reduce((sum, v) => sum + v.count, 0) },
  ] : data
  const slices = visible.map(entry => ({ ...entry, name: serviceName(entry.name) }))
  return (
    <article className="panel chart">
      <div className="card-heading">
        <h2><ChartPie size={19} />Service distribution</h2>
        <span className="text-xs text-dim">{data.length} {data.length === 1 ? "service" : "services"}</span>
      </div>
      {total ? (
        <div className="services">
          <div className="ring-chart">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={slices} dataKey="count" startAngle={90} endAngle={-270}
                  innerRadius="71%" outerRadius="95%" stroke="none" paddingAngle={slices.length > 1 ? 2 : 0}
                  cornerRadius={3} isAnimationActive={false}>
                  {slices.map((s,i) => <Cell fill={colors[i]} key={i} />)}
                </Pie>
                <Tooltip {...tooltip} />
              </PieChart>
            </ResponsiveContainer>
            <div className="ring-label"><strong>{total}</strong><span>Open ports</span></div>
          </div>
          <ul className="legend">
            {slices.map(({name, count},i) => (
              <li key={i}>
                <span className="dot" style={{background:colors[i]}} />
                <span className="truncate" title={name}>{name}</span>
                <span className="numeral">{count}</span>
                <span className="numeral text-dim">{Math.round(100*count/total)}%</span>
              </li>
            ))}
          </ul>
        </div>
      ) : <div className="chart-empty">No services recorded</div>}
    </article>
  )
}

export default function Charts({ stats }) {
  return (
    <section className="charts grid gap-5 lg:grid-cols-2">
      <Ports data={stats.top_open_ports} />
      <Services data={stats.common_services} total={stats.open_ports} />
    </section>
  )
}
