#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
if [[ ! -x .venv/bin/python ]]; then
    python3 -m venv .venv
fi
.venv/bin/python -m pip install -r backend/requirements-dev.txt
export DATABASE_URL="${DATABASE_URL:-sqlite:///./scans.db}"
exec .venv/bin/python -m uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8010 --reload --reload-dir backend/app
