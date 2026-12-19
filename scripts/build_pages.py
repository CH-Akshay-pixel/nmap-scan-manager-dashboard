"""Build a standalone PortScope demo from the bundled XML, isolated from local scans."""
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))
# Set this before importing the app. A real scan database is never opened.
os.environ["DATABASE_URL"] = "sqlite:///:memory:"

from app.database import Base, SessionLocal, engine
from app.main import load_demo, stats


def main():
    Base.metadata.create_all(engine)
    with SessionLocal() as db:
        scan = load_demo(db)
        sample = {
            "scan": scan.model_dump(mode="json", exclude={"created_at"}),
            "stats": stats(db).model_dump(mode="json"),
        }
    frontend = ROOT / "frontend"
    npm = shutil.which("npm")
    if not npm:
        raise SystemExit("Install Node and npm first.")
    subprocess.run(
        [npm, "run", "build", "--", "--mode", "demo", "--base", "./", "--outDir", "dist-pages"],
        cwd=frontend,
        env={**os.environ, "VITE_PORTSCOPE_SAMPLE": json.dumps(sample)},
        check=True,
    )
    (frontend / "dist-pages" / ".nojekyll").touch()


if __name__ == "__main__":
    main()
