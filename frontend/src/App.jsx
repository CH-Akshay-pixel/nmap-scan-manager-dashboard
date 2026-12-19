import { useEffect, useState } from "react"
import {
  BookOpen, CircleAlert, Code2, FlaskConical, History as Clock, LayoutDashboard, LoaderCircle,
  Plus, RefreshCw, ShieldCheck, X,
} from "lucide-react"
import { api, isPublicDemo } from "./api"
import Metrics from "./components/Metrics"
import Charts from "./components/Charts"
import History from "./components/History"
import { Guide, NewScan, ScanDetails } from "./components/Dialogs"

const repository = "https://github.com/CH-Akshay-pixel/nmap-scan-manager-dashboard"
const demoOnly = isPublicDemo || import.meta.env.VITE_DEMO_ONLY === "true"

function Header({ full, navigate, guide, refresh, online, busy }) {
  return (
    <header>
      <div className="wrap topbar">
        <button className="brand" onClick={() => navigate(false)}>
          <img src={import.meta.env.BASE_URL + "radar.svg"} width="36" height="36" alt="" />
          <span>Port<span className="text-accent">Scope</span></span>
        </button>
        <nav aria-label="Main">
          <button aria-current={!full ? "page" : undefined} onClick={() => navigate(false)}>
            <LayoutDashboard size={17} />Dashboard
          </button>
          <button aria-current={full ? "page" : undefined} onClick={() => navigate(true)}>
            <Clock size={17} />History
          </button>
          <button onClick={guide}><BookOpen size={17} />Lab guide</button>
        </nav>
        <div className="flex items-center gap-3.5 ml-auto">
          <span className={`connection ${online ? "online" : ""}`}>
            <span className="dot" /> {isPublicDemo ? "Demo mode" : online ? "API online" : "Connecting"}
          </span>
          {isPublicDemo ? (
            <a className="iconbtn refresh" href={repository} target="_blank" rel="noopener noreferrer"
              aria-label="View source on GitHub" title="View source on GitHub"><Code2 size={18} /></a>
          ) : <button className="iconbtn refresh" onClick={refresh} aria-label="Refresh dashboard" disabled={busy} title="Refresh dashboard">
            <RefreshCw size={16} className={busy ? "animate-spin" : ""} />
          </button>}
        </div>
      </div>
    </header>
  )
}

export default function App() {
  const [stats, setStats] = useState(null)
  const [scans, setScans] = useState([])
  const [online, setOnline] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [modal, setModal] = useState(null)
  const [notice, setNotice] = useState("")
  const [full, setFull] = useState(location.hash === "#history")

  useEffect(() => {
    const update = () => setFull(location.hash === "#history")
    window.addEventListener("hashchange", update)
    action(refresh)
    return () => window.removeEventListener("hashchange", update)
  }, [])

  useEffect(() => {
    if (!notice) return
    const id = setTimeout(() => setNotice(""), 4500)
    return () => clearTimeout(id)
  }, [notice])

  function navigate(history) {
    location.hash = history ? "history" : "dashboard"
    window.scrollTo(0, 0)
  }

  function open(value) {
    setError("")
    setNotice("")
    setModal(value)
  }

  async function action(fn) {
    if (busy) return
    setError("")
    setBusy(true)
    try {
      await fn()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function refresh() {
    try {
      const [summary, results] = await api.summary()
      setStats(summary)
      setScans(results)
      setOnline(true)
    } catch (err) {
      setOnline(false)
      throw err
    }
  }

  const loadDemo = () => action(async () => {
    await api.demo()
    open(null)
    navigate(false)
    await refresh()
    setNotice("Demo saved. The totals now include sample data.")
  })

  const run = body => action(async () => {
    const result = await api.scan(body)
    open(result)
    await refresh()
  })

  const remove = id => action(async () => {
    await api.remove(id)
    open(null)
    await refresh()
    setNotice("Scan and related records deleted.")
  })

  const close = () => open(null)
  const dialog = { close, busy, error }

  return (
    <>
      <Header full={full} navigate={navigate} guide={() => open("guide")} online={online}
        refresh={() => action(refresh)} busy={busy} />
      <main className="wrap">
        <div className="intro">
          <h1>{full ? "Scan history" : "Scan overview"}</h1>
          <div className="actions">
            <button className="btn" onClick={loadDemo} disabled={busy}><FlaskConical size={17} />Load Demo Scan</button>
            <button className="btn primary" onClick={() => open("new")} disabled={busy}><Plus size={19} />New Scan</button>
          </div>
        </div>
        {error && !modal && <p role="alert"><CircleAlert size={18} />{error}</p>}
        {stats ? <>
          {!full && <><Metrics stats={stats} /><Charts stats={stats} /></>}
          <History key={String(full)} scans={scans} full={full} viewAll={() => navigate(true)}
            showDetails={id => action(async () => open(await api.details(id)))} loadDemo={loadDemo} busy={busy} />
          <footer>
            <span><ShieldCheck size={15} />{demoOnly ? "Demo only · Live scans disabled" : "Authorized lab use only"}</span>
            {isPublicDemo ? <a className="link" href={repository} target="_blank" rel="noopener noreferrer">
              <Code2 size={15} />View source on GitHub
            </a> : <span>{stats.demo_scans ? `Totals include ${stats.demo_scans} demo scan${stats.demo_scans === 1 ? "" : "s"}` : "No demo scans included"}</span>}
          </footer>
        </> : busy && <div className="empty"><LoaderCircle className="animate-spin" />Loading scans…</div>}
      </main>
      {notice && <div className="toast" role="status">{notice}<button onClick={() => setNotice("")} aria-label="Dismiss"><X size={16} /></button></div>}
      {modal === "new" && <NewScan {...dialog} run={run} demo={loadDemo} demoOnly={demoOnly} />}
      {modal === "guide" && <Guide close={close} />}
      {modal?.id && <ScanDetails {...dialog} scan={modal} remove={remove} />}
    </>
  )
}
