import os
import tempfile
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

# Always isolate tests from both the user's SQLite file and Compose database.
test_dir = tempfile.TemporaryDirectory()
os.environ["DATABASE_URL"] = "sqlite:///" + str(Path(test_dir.name) / "test.db")
os.environ["LAB_TARGETS"] = ""

from app.database import Base, engine
from app.main import app


@pytest.fixture
def client():
    with TestClient(app) as http:
        yield http
    Base.metadata.drop_all(engine)
