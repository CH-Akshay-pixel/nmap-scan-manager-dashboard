import { useState } from "react"
import { ArrowUpRight, ChevronLeft, ChevronRight, FlaskConical, History as Clock, Monitor, Search } from "lucide-react"
import { formatTime, profiles } from "../api"

export function Status({ status }) {
  return <span className={`status ${status}`}><span className="dot" />{status}</span>
}

export function DemoBadge() {
  return <span className="demo"><FlaskConical size={12} />Demo</span>
}

export default function History({ scans, full, viewAll, showDetails, loadDemo, busy }) {
  const [search, setSearch] = useState("")
  const [filter, setFilter] = useState("")
  const [page, setPage] = useState(0)
  const matches = scans.filter(s =>
    (!filter || filter === s.profile) && s.target.toLowerCase().includes(search.toLowerCase().trim()))
  const size = full ? 10 : 5
  const last = Math.max(0, Math.ceil(matches.length / size) - 1)
  const current = Math.min(page, last)
  const rows = matches.slice(current * size, (current + 1) * size)
  return (
    <section className="panel overflow-hidden" aria-label="Saved scan history">
      <div className={`card-heading ${full ? "filters" : ""}`}>
        {full ? <>
          <label className="search">
            <Search size={16} />
            <input placeholder="Search targets" aria-label="Search targets" value={search}
              onChange={e => { setSearch(e.target.value); setPage(0) }} />
          </label>
          <select aria-label="Filter profiles" value={filter} onChange={e => { setFilter(e.target.value); setPage(0) }}>
            <option value="">All profiles</option>
            {Object.entries(profiles).map(([key, p]) => <option value={key} key={key}>{p.title}</option>)}
          </select>
        </> : <>
          <h2><Clock size={19} />Scan history</h2>
          <button className="link" onClick={viewAll}>View all <ArrowUpRight size={15} /></button>
        </>}
      </div>
      {rows.length ? <>
        <table>
          <thead>
            <tr><th>Target</th><th>Profile</th><th>Hosts</th><th>Open ports</th><th>Status</th><th>Scan time</th><th /></tr>
          </thead>
          <tbody>
            {rows.map(scan => (
              <tr key={scan.id} onClick={() => showDetails(scan.id)}>
                <td data-label="Target">
                  <button className="target" aria-label={`View scan ${scan.id} for ${scan.target}`}>
                    <Monitor size={16} className="text-dim" />{scan.target}
                    {scan.is_demo && <DemoBadge />}
                  </button>
                </td>
                <td data-label="Profile">{profiles[scan.profile]?.title || scan.profile}</td>
                <td data-label="Hosts" className="numeral">{scan.host_count}</td>
                <td data-label="Open ports" className="numeral">{scan.open_port_count}</td>
                <td data-label="Status"><Status status={scan.status} /></td>
                <td data-label="Scan time" className="time">{formatTime(scan.created_at)}</td>
                <td><ChevronRight size={17} className="text-dim" /></td>
              </tr>
            ))}
          </tbody>
        </table>
        {full && last > 0 && <div className="pager">
          <button className="iconbtn" aria-label="Previous page" disabled={!current} onClick={() => setPage(current - 1)}><ChevronLeft size={17} /></button>
          {current + 1} / {last + 1}
          <button className="iconbtn" aria-label="Next page" disabled={current >= last} onClick={() => setPage(current + 1)}><ChevronRight size={17} /></button>
        </div>}
      </> : <div className="empty">
        {scans.length ? "No scans match these filters." : <>
          <p>No scans yet. Explore six fictional hosts without sending network traffic.</p>
          <button className="link" disabled={busy} onClick={loadDemo}><FlaskConical size={16} />Load Demo Scan</button>
        </>}
      </div>}
    </section>
  )
}
