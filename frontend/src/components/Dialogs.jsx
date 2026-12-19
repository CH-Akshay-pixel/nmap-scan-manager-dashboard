import { useEffect, useRef, useState } from "react"
import { BookOpen, ChevronRight, FlaskConical, LoaderCircle, Monitor, Radar, ShieldCheck, Trash2, X } from "lucide-react"
import { formatTime, isPublicDemo, profiles, serviceName } from "../api"
import { DemoBadge, Status } from "./History"

export function Dialog({ title, icon: Icon, close, locked, children, drawer }) {
  const ref = useRef(null)
  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog ref={ref} className={drawer ? "drawer" : ""} aria-label={title}
      onCancel={e => { e.preventDefault(); if (!locked) close() }}
      onClick={e => { if (e.target === e.currentTarget && !locked) close() }}>
      <div className="dialog-content">
        <div className="card-heading">
          <h2><Icon size={20} />{title}</h2>
          <button className="iconbtn" onClick={close} disabled={locked} aria-label="Close"><X size={18} /></button>
        </div>
        {children}
      </div>
    </dialog>
  )
}

export function NewScan({ close, run, demo, busy, error, demoOnly }) {
  const [target, setTarget] = useState("127.0.0.1")
  const [profile, setProfile] = useState("quick_tcp")
  const [authorized, setAuthorized] = useState(false)
  return (
    <Dialog title="New scan" icon={Radar} close={close} locked={busy}>
      <form className="dialog-body" onSubmit={e => {e.preventDefault(); run({ target, profile, authorized })}}>
        <div className="notice">
          <ShieldCheck size={19} className="shrink-0" />
          {demoOnly ? "This preview only loads sample data. Start the app locally to run an authorized scan." :
            "Use localhost or a single private IPv4 address registered in LAB_TARGETS. Only scan devices you have permission to test."}
        </div>
        <label>Target
          <input required className="numeral" maxLength={15} value={target} disabled={busy || demoOnly}
            placeholder="127.0.0.1" onChange={e => {setTarget(e.target.value); setAuthorized(false)}} />
        </label>
        <label>Scan profile
          <select value={profile} disabled={busy || demoOnly} onChange={e => setProfile(e.target.value)}>
            {Object.entries(profiles).map(([key,p]) => <option key={key} value={key}>{p.title}</option>)}
          </select>
          <small>{profiles[profile].note}</small>
        </label>
        <label className="check">
          <input type="checkbox" checked={authorized} required disabled={busy || demoOnly}
            onChange={e => setAuthorized(e.target.checked)} />
          I confirm I have authorization to scan this target
        </label>
        {error && <p role="alert">{error}</p>}
        <div className="actions">
          <button type="button" className="btn" onClick={demo} disabled={busy}><FlaskConical size={17} />Load Demo Scan</button>
          <button className="btn primary" disabled={busy || !authorized || !target || demoOnly}>
            {busy ? <><LoaderCircle size={17} className="animate-spin" />Working…</> : <><Radar size={17} />Run Scan</>}
          </button>
        </div>
      </form>
    </Dialog>
  )
}

export function ScanDetails({ scan, close, remove, busy, error }) {
  const [confirm, setConfirm] = useState(false)
  return (
    <Dialog title={`Scan details · #${scan.id}`} icon={Radar} close={close} locked={busy} drawer>
      <div className="dialog-body">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h3 className="flex items-center gap-2 text-lg">{scan.target}{scan.is_demo && <DemoBadge />}</h3>
          <Status status={scan.status} />
        </div>
        <div className="text-muted text-sm -mt-3">{profiles[scan.profile].title} · {formatTime(scan.created_at)}</div>
        {scan.is_demo && <p className="notice">Synthetic XML fixture. No network scan was performed.</p>}
        {scan.message && <p role="alert">{scan.message}</p>}
        <div className="flex items-center justify-between">
          <h3>Active hosts ({scan.host_count})</h3>
          <span className="text-muted text-sm">{scan.open_port_count} open ports</span>
        </div>
        {!scan.hosts.length && scan.status === "completed" && <p className="text-muted">No host responded from this scan location.</p>}
        {scan.hosts.map((host, i) => (
          <details key={host.address} open={i === 0} className="host">
            <summary>
              <Monitor size={17} className="text-accent" />
              <span className="flex-1 min-w-0">
                <span className="numeral">{host.address}</span>
                {host.hostname && <span className="block text-xs text-muted truncate mt-1">{host.hostname}</span>}
              </span>
              <span className="text-muted text-xs">{host.ports.length} open</span>
              <ChevronRight size={16} className="arrow" />
            </summary>
            <p className="os">OS estimate · {host.os_name || "Unavailable"}</p>
            {host.ports.length ? <div className="port-list">
              <div><span>Port</span><span>Service</span><span>Product / version</span></div>
              {host.ports.map(p => <div key={p.protocol + p.number}>
                <span className="numeral">{p.number}/{p.protocol}</span>
                <span>{serviceName(p.service)}</span><span>{[p.product, p.version].filter(Boolean).join(" ") || "—"}</span>
              </div>)}
            </div> : <p className="p-4 text-sm text-muted">{scan.profile === "host_discovery" ?
              "Host discovery does not check ports." : "No open ports in the selected profile."}</p>}
          </details>
        ))}
        {error && <p role="alert">{error}</p>}
        {confirm ? <div className="space-y-3">
          <p>Delete this scan and its host and port records?</p>
          <div className="actions">
            <button className="btn" disabled={busy} onClick={() => setConfirm(false)}>Cancel</button>
            <button className="btn danger" disabled={busy} onClick={() => remove(scan.id)}>Confirm delete</button>
          </div>
        </div> : <button className="link danger self-start" onClick={() => setConfirm(true)}>
          <Trash2 size={16} />Delete scan
        </button>}
      </div>
    </Dialog>
  )
}

export function Guide({ close }) {
  return (
    <Dialog title="Lab guide" icon={BookOpen} close={close}>
      <div className="dialog-body guide">
        <section><h3>1. Start with the sample</h3>
          <p>{isPublicDemo
            ? "The demo starts with a fictional Nmap report. Load another copy to see how repeated scans change the totals. Reload the page to reset."
            : "Choose Load Demo Scan to save a fictional Nmap report. Look for six active hosts, 21 open ports and SSH as the most frequent service."}</p></section>
        <section><h3>2. Read the results</h3>
          <p>Select a row in scan history to expand a host. An open port means a service was reachable during that scan. Verify the service and who needs access before treating it as a security issue.</p></section>
        <section><h3>3. Understand the totals</h3>
          <p>Active hosts counts distinct IP addresses. Charts count open port observations across all saved scans, including repeated and demo results. Delete a demo from its details to exclude it.</p></section>
        <section><h3>4. Try your own localhost</h3>
          <p>In your local installation, open New Scan and keep 127.0.0.1. With Docker, this is the backend container. Only run scans with explicit permission.</p></section>
        <button className="btn primary self-end" onClick={close}>Got it</button>
      </div>
    </Dialog>
  )
}
