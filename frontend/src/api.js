import { makeDemoApi } from "./demo"

export const isPublicDemo = import.meta.env.MODE === "demo"

export const profiles = {
  quick_tcp: { title: "Quick TCP", note: "Check the 100 most common TCP ports." },
  service_version: { title: "Service & version", note: "Identify services on the 50 most common TCP ports." },
  host_discovery: { title: "Host discovery", note: "Check if the device responds without listing its ports." },
}

async function request(path, method = "GET", data) {
  const response = await fetch("/api/" + path, {
    method,
    ...(data && { headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) }),
  })
  if (response.status === 204) return
  const result = await response.json().catch(() => null)
  if (!response.ok || !result) {
    const message = Array.isArray(result?.detail) ? result.detail[0].msg : result?.detail
    throw new Error(message?.replace(/^Value error, /, "") || "Cannot reach the scan API. Check the backend.")
  }
  return result
}

export const api = isPublicDemo ? makeDemoApi(import.meta.env.VITE_PORTSCOPE_SAMPLE) : {
  summary: () => Promise.all([request("stats"), request("scans")]),
  details: id => request("scans/" + id),
  remove: id => request("scans/" + id, "DELETE"),
  scan: body => request("scans", "POST", body),
  demo: () => request("scans/demo", "POST", {}),
}

export const serviceName = name => ({
  postgresql: "PostgreSQL", mysql: "MySQL", domain: "DNS", unknown: "Unknown", other: "Other",
}[name] || name?.toUpperCase() || "—")

export const formatTime = value => new Date(value).toLocaleString("en-US", {
  month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit",
})
