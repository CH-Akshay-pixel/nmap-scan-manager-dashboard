from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import Depends, FastAPI, HTTPException, Request, Response
from sqlalchemy import distinct, func, select, text
from sqlalchemy.orm import Session, selectinload
from starlette.middleware.trustedhost import TrustedHostMiddleware

from . import scanner
from .database import Base, engine, get_db
from .models import Host, Port, Scan
from .parser import parse_xml
from .schemas import Count, Details, HostOut, ScanRequest, Stats, Summary

SAMPLE = Path(__file__).resolve().parents[1] / "sample_data" / "sample_scan.xml"


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(engine)
    yield


app = FastAPI(title="Nmap Scan Manager & Visualization Dashboard", lifespan=lifespan)
app.add_middleware(TrustedHostMiddleware, allowed_hosts=["localhost", "127.0.0.1", "testserver"])


@app.middleware("http")
async def restrict_browser_requests(request: Request, call_next):
    # Keep browser writes same-origin. CLI clients do not send Fetch Metadata.
    if request.method not in {"GET", "HEAD"}:
        if request.headers.get("sec-fetch-site") in {"cross-site", "same-site"}:
            return Response(status_code=403)
        if request.method == "POST" and request.headers.get("content-type", "").split(";")[0] != "application/json":
            return Response(status_code=415)
    return await call_next(request)


@app.get("/api/health")
def health(db: Session = Depends(get_db)):
    db.execute(text("SELECT 1"))
    return {"status": "ok"}


def details(scan: Scan) -> Details:
    return Details(
        id=scan.id, created_at=scan.created_at, target=scan.target,
        profile=scan.profile, is_demo=scan.is_demo, status=scan.status,
        message=scan.message, host_count=len(scan.hosts),
        open_port_count=sum(len(host.ports) for host in scan.hosts),
        hosts=[HostOut.model_validate(host) for host in scan.hosts],
    )


def save(db: Session, scan: Scan) -> Details:
    db.add(scan)
    db.commit()
    return details(scan)


@app.post("/api/scans", status_code=201)
def create_scan(body: ScanRequest, db: Session = Depends(get_db)) -> Details:
    """Run a fixed profile against one authorized target. Failures are saved as failed."""
    if not scanner.registered(body.target):
        raise HTTPException(403, "This address is outside your registered lab. Check LAB_TARGETS.")
    if not scanner.scan_slot.acquire(blocking=False):
        raise HTTPException(409, "Another scan is running. Wait for it to finish.")
    try:
        scan = Scan(target=body.target, profile=body.profile.value, is_demo=False, status="completed")
        try:
            scan.hosts = parse_xml(scanner.run_scan(body.target, body.profile))
        except scanner.ScanError as exc:
            scan.status, scan.message = "failed", str(exc)
        return save(db, scan)
    finally:
        scanner.scan_slot.release()


@app.post("/api/scans/demo", status_code=201)
def load_demo(db: Session = Depends(get_db)) -> Details:
    """Read the built-in XML without invoking Nmap or contacting any hosts."""
    return save(db, Scan(
        target="Practice lab", profile="service_version", status="completed",
        is_demo=True, hosts=parse_xml(SAMPLE.read_bytes())
    ))


@app.get("/api/scans")
def history(db: Session = Depends(get_db)) -> list[Summary]:
    query = (
        select(
            Scan.id, Scan.created_at, Scan.target, Scan.profile, Scan.status,
            Scan.is_demo, Scan.message,
            func.count(distinct(Host.id)).label("host_count"),
            func.count(Port.id).label("open_port_count"),
        )
        .select_from(Scan).outerjoin(Host).outerjoin(Port)
        .group_by(Scan.id).order_by(Scan.created_at.desc(), Scan.id.desc())
    )
    return [Summary(**row) for row in db.execute(query).mappings()]


def get_record(db: Session, scan_id: int) -> Scan:
    scan = db.get(Scan, scan_id, options=[selectinload(Scan.hosts).selectinload(Host.ports)])
    if scan is None:
        raise HTTPException(404, "Scan not found.")
    return scan


@app.get("/api/scans/{scan_id}")
def get_scan(scan_id: int, db: Session = Depends(get_db)) -> Details:
    return details(get_record(db, scan_id))


@app.delete("/api/scans/{scan_id}", status_code=204)
def delete_scan(scan_id: int, db: Session = Depends(get_db)):
    db.delete(get_record(db, scan_id))
    db.commit()
    return Response(status_code=204)


@app.get("/api/stats")
def stats(db: Session = Depends(get_db)) -> Stats:
    """Count all recorded open observations and deduplicate hosts by IPv4 address."""
    def counts(column, limit=None):
        stmt = (select(column, func.count()).group_by(column)
                .order_by(func.count().desc(), column).limit(limit))
        return [Count(name=str(item), count=n) for item, n in db.execute(stmt)]

    services = counts(Port.service)
    return Stats(
        total_scans=db.scalar(select(func.count(Scan.id))),
        demo_scans=db.scalar(select(func.count(Scan.id)).where(Scan.is_demo.is_(True))),
        unique_hosts=db.scalar(select(func.count(distinct(Host.address)))),
        open_ports=sum(service.count for service in services),
        most_common_service=services[0].name if services else None,
        top_open_ports=counts(Port.number, 7),
        common_services=services,
    )
