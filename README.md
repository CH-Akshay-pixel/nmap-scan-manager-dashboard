# PortScope

**Nmap Scan Manager & Visualization Dashboard**

[**Open the interactive demo ↗**](https://ch-akshay-pixel.github.io/nmap-scan-manager-dashboard/) · [Run locally](#quick-start-with-docker-compose) · [Review scan safeguards](#scan-policy)

PortScope helps you read Nmap results and track services in an authorized home lab. Select a scan to see which devices responded, which ports were open and which services Nmap recognized.

**React · Vite · Tailwind CSS · Recharts · Lucide · FastAPI · Pydantic · SQLAlchemy · PostgreSQL / SQLite**

[![PortScope showing six fictional lab hosts and 21 open ports](docs/dashboard.png)](https://ch-akshay-pixel.github.io/nmap-scan-manager-dashboard/)

## Try the demo first

The public demo opens with six fictional hosts. You can expand a host, inspect its services, add a second copy of the sample or delete a scan. Refresh to start over. The demo runs entirely in your browser. It has no live scanner or database connection.

### Reproduce the demo locally

1. Start the app using one of the options below. Open [the dashboard](http://127.0.0.1:5173).
2. Click **Load Demo Scan**. A fresh database now has one synthetic scan, six active hosts and 21 open port observations. SSH appears six times.
3. Select **Practice lab** in the history. Expand the hosts to compare service names, products, version strings and OS estimates.
4. Look for port 5432 on the three hosts that report PostgreSQL. Which clients actually need database access? Check the table below for a possible recommendation.
5. Delete the demo from its details and watch the totals update. A demo never runs Nmap or contacts the addresses in the XML.

<details>
<summary>See a host and its open ports</summary>

![Scan details with the gateway expanded](docs/scan-details.png)

</details>

## Quick start with Docker Compose

Use Docker with Compose v2. The backend image includes Nmap. The database stores data in a named volume.

```bash
git clone https://github.com/CH-Akshay-pixel/nmap-scan-manager-dashboard.git
cd nmap-scan-manager-dashboard
cp .env.example .env
```

Set `POSTGRES_PASSWORD` in `.env` to a unique URL-safe password before the first start. You can generate one locally with `python3 -c "import secrets; print(secrets.token_hex(24))"`. Leave `LAB_TARGETS` empty for a localhost-only installation.

```bash
docker compose up --build -d --wait
docker compose ps
```

- [Dashboard](http://127.0.0.1:5173) runs behind Nginx.
- [FastAPI documentation](http://127.0.0.1:8010/docs) lists the API operations. [Health check](http://127.0.0.1:8010/api/health) checks database connectivity.
- Stop with `docker compose down`. The named volume retains the scan history.

**Where is localhost?** With Compose, 127.0.0.1 refers to the backend container. An empty port list can be the correct result. Use the manual setup to check services listening on the computer running FastAPI.

## Manual setup with SQLite

Use Python 3.11+ and Node 22.12+ or Node 24. Nmap is optional for the demo. For live checks, install [Nmap](https://nmap.org/download.html) on the backend machine and verify that `nmap --version` works as a regular user.

On macOS or Linux, run `./scripts/backend.sh` and `./scripts/frontend.sh` in separate terminals from the repository root. Both scripts install their own dependencies. Alternatively, run these steps manually.

**Terminal 1**

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r backend/requirements-dev.txt
export DATABASE_URL=sqlite:///./scans.db
python -m uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8010
```

**Terminal 2**

```bash
cd frontend
npm ci
npm run dev
```

Open [the dashboard](http://127.0.0.1:5173) using the same URL as Compose. Stop the servers with Ctrl+C. Run only one setup at a time because they share ports. The manual backend reads environment variables from the shell and defaults to SQLite. Set `DATABASE_URL` to a PostgreSQL connection URL to switch databases. Compose supplies its own PostgreSQL URL.

## Scan policy

**Only use this software on localhost or a device you own or have explicit permission to assess.** Private IP space can belong to a workplace, school or shared network. A private address alone does not establish permission. Do not expose the API or dashboard to the internet. The app has no user accounts or multi-tenant access controls.

- The API uses Python’s `ipaddress` module. It normalizes `localhost` to `127.0.0.1` and allows individual IPv4 addresses within `10.0.0.0/8`, `172.16.0.0/12` and `192.168.0.0/16`. It rejects other addresses, CIDR targets, lists, hostnames, IPv6, mixed command strings and raw flags.
- Private devices have a second check. Register only the specific authorized addresses in `LAB_TARGETS`, separated by commas. Set this in `.env` for Compose or export it in the manual backend shell. Restart the backend after changes. The UI accepts one address per run.
- **New Scan** requires an authorization checkbox. The server also requires the JSON boolean `authorized: true` and rejects unknown request fields. A checkbox records intent for this request. It cannot prove permission.
- A fixed profile supplies the arguments to `subprocess.run` with `shell=False`. No command is interpolated into a shell. All profiles add `-n` to prevent reverse DNS and `-oX -` for XML on standard output. One scan runs at a time per backend process, with a 90-second timeout.
- Compose binds both web ports to loopback. PostgreSQL has no published port. The backend runs as a non-root user with all Linux capabilities dropped. Browser requests use a same-origin API proxy.
- An unavailable binary, timeout or invalid scan output produces a **failed** record with a message. Only the separate demo operation loads sample data.

| Profile | Purpose | Fixed Nmap options before XML and DNS options |
| --- | --- | --- |
| `quick_tcp` | Check the 100 most common TCP ports | `-sT --top-ports 100 -T4` |
| `service_version` | Ask about service and version on the 50 most common ports | `-sV --top-ports 50 -T4` |
| `host_discovery` | Check whether one device responds | `-sn` |

## Architecture

```mermaid
flowchart LR
    A[React dashboard] -->|Same-origin JSON| B[FastAPI + Pydantic]
    B -->|Check consent, target and profile| C[Local Nmap subprocess]
    C -->|XML on stdout| D[ElementTree parser]
    B -->|Demo only| E[Bundled sample XML]
    E --> D
    D --> F[SQLAlchemy]
    B <-->|History and aggregates| F
    F --> G[(PostgreSQL)]
    F -. Local fallback .-> H[(SQLite)]
```

The parser keeps hosts marked **up** and individual ports marked **open**. Closed, filtered and ambiguous states are excluded. A discovery result can contain an active host with no port records. The schema links each scan to its hosts and each host to its ports. Deletion cascades through both relationships.

### Interpreting the charts

- **Total scans** includes completed, failed and demo records. **Active hosts found** counts distinct IPv4 addresses across saved results. It does not measure current uptime.
- **Open ports** counts observations. Saving the same demo twice yields 42 observations across six distinct hosts. The charts include demos until you delete them.
- **Top open ports** ranks the seven most frequently observed port numbers. **Service distribution** groups service labels across the entire history. Small categories are combined as Other when there are more than six.
- A port label can come from a lookup. Treat product names, versions and OS values as estimates. These profiles do not request dedicated OS fingerprinting. Missing values remain unavailable. An open port alone does not establish a vulnerability.

## API

| Method | Endpoint | Result |
| --- | --- | --- |
| POST | `/api/scans` | Validate one authorized request and save its outcome |
| POST | `/api/scans/demo` | Save the bundled XML with a demo flag. Send an empty JSON object |
| GET | `/api/scans` | Most recent scan summaries first |
| GET | `/api/scans/{id}` | Hosts, open ports and service metadata |
| DELETE | `/api/scans/{id}` | Delete the scan and associated rows |
| GET | `/api/stats` | Counts, top ports and service frequencies |
| GET | `/api/health` | Database connectivity |

The live endpoint returns HTTP 201 when it creates a record. Inspect the record’s `status` to distinguish completion from failure. Invalid input returns 422, an unregistered private address returns 403, and a busy scanner returns 409.

## Example remediation notes

These examples are review questions for a system owner. Confirm the service, intended audience and change plan before acting.

| Port | Common service | What to verify | Suggested action |
| --- | --- | --- | --- |
| 22 | SSH | Who needs administration access? | Limit source devices and use key-based sign-in. Test alternate access before changing authentication. |
| 80 | HTTP | Can sensitive pages load over plain HTTP? | Redirect to HTTPS and serve sign-in forms only over TLS. |
| 443 | HTTPS | Is the certificate valid for this hostname? | Renew expiring certificates, automate renewal and keep the web server updated. |
| 3306 | MySQL | Which applications use this database? | Bind to an appropriate private interface, limit approved clients and use least-privilege accounts. |
| 5432 | PostgreSQL | Do access rules match the intended clients? | Narrow listener and host-based access rules, require encrypted connections and review role privileges. |

## Verification and project structure

After installing the manual dependencies, run `./scripts/check.sh` or run each check separately.

```bash
.venv/bin/python -m pytest -q
cd frontend
npm run build
```

Tests use a temporary SQLite database and mock the subprocess. They never scan a network. They cover input validation, fixed argument lists, authorization, invalid XML, demo parsing, database aggregation, cascading deletes and missing binaries.

| Path | Responsibility |
| --- | --- |
| `backend/app/scanner.py` | Address policy, profiles and bounded subprocess |
| `backend/app/parser.py` | XML conversion |
| `backend/app/models.py`, `schemas.py`, `database.py` | Persistence and API data types |
| `backend/app/main.py` | REST routes and aggregate queries |
| `backend/sample_data/sample_scan.xml` | Fictional RFC 5737 addresses for practice |
| `backend/tests/` | Offline pytest suite |
| `frontend/src/components/` | Charts, cards, history and scan dialogs |
| `frontend/src/api.js` | Same-origin API client |
| `scripts/` | Local setup and verification |

## Static portfolio build

With the manual dependencies installed, run `.venv/bin/python scripts/build_pages.py` from the repository root. The script processes the synthetic XML in a fresh in-memory database and builds a static site in `frontend/dist-pages/`. The public demo uses the same React components as the local application. Only the sample data and static assets go to the root of the `gh-pages` branch. Keep the FastAPI service local.

## Portfolio summary

Built a React and FastAPI dashboard that parses Nmap XML, stores scan history in PostgreSQL, and visualizes port and service observations. Enforced single-device scope and fixed scan profiles, and tested the API with isolated SQLite fixtures.
