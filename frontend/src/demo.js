// The GitHub Pages build has no API connection. It starts with one synthetic
// record and keeps changes only in this tab until the visitor reloads it.
export function makeDemoApi(sample) {
  const { scan, stats } = JSON.parse(sample)
  let nextId = 1
  let scans = []

  function add() {
    const record = { ...scan, id: nextId++, created_at: new Date().toISOString() }
    scans = [record, ...scans]
    return record
  }

  function summary() {
    const n = scans.length
    // All records are copies of the same fixture, so their IP addresses overlap.
    const scale = rows => n ? rows.map(row => ({ ...row, count: n * row.count })) : []
    return [{
      total_scans: n,
      demo_scans: n,
      unique_hosts: n ? stats.unique_hosts : 0,
      open_ports: n * stats.open_ports,
      most_common_service: n ? stats.most_common_service : null,
      top_open_ports: scale(stats.top_open_ports),
      common_services: scale(stats.common_services),
    }, scans]
  }

  add()
  return {
    summary,
    details: id => scans.find(record => record.id === id),
    remove: id => { scans = scans.filter(record => record.id !== id) },
    demo: add,
    scan() { throw new Error("Live scanning is disabled in this demo.") },
  }
}
