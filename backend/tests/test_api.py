import subprocess
from unittest.mock import Mock

import pytest

from app import scanner

VALID = {"target": "localhost", "profile": "quick_tcp", "authorized": True}


@pytest.mark.parametrize("change", [
    {"target": "8.8.8.8"}, {"target": "127.0.0.1; whoami"}, {"target": "$(id)"},
    {"authorized": False}, {"authorized": 1}, {"profile": "-A"}, {"flags": "-sV"},
])
def test_invalid_requests_never_execute(client, monkeypatch, change):
    run = Mock()
    monkeypatch.setattr(scanner, "run_scan", run)
    assert client.post("/api/scans", json={**VALID, **change}).status_code == 422
    run.assert_not_called()


def test_cross_site_and_unregistered_devices(client):
    assert client.post("/api/scans", json=VALID, headers={"Sec-Fetch-Site": "cross-site"}).status_code == 403
    assert client.post("/api/scans", json={**VALID, "target": "192.168.1.10"}).status_code == 403
    assert client.post("/api/scans/demo", content=b"").status_code == 415


def test_demo_stats_details_delete(client, monkeypatch):
    run = Mock()
    monkeypatch.setattr(scanner, "run_scan", run)
    first = client.post("/api/scans/demo", json={})
    assert first.status_code == 201
    assert first.json()["is_demo"] and first.json()["host_count"] == 6
    client.post("/api/scans/demo", json={})
    run.assert_not_called()
    stored = client.get("/api/scans").json()
    assert len(stored) == 2 and stored[0]["open_port_count"] == 21
    stats = client.get("/api/stats").json()
    assert stats["unique_hosts"] == 6 and stats["total_scans"] == 2
    assert stats["most_common_service"] == "ssh" and stats["open_ports"] == 42
    assert stats["top_open_ports"][0] == {"name": "22", "count": 12}
    path = "/api/scans/" + str(first.json()["id"])
    assert client.get(path).json()["hosts"][0]["ports"][0]["number"] == 22
    assert client.delete(path).status_code == 204
    assert client.get(path).status_code == 404
    assert client.get("/api/stats").json()["open_ports"] == 21


def test_missing_nmap_does_not_fabricate_results(client, monkeypatch):
    monkeypatch.setattr(subprocess, "run", Mock(side_effect=FileNotFoundError))
    result = client.post("/api/scans", json=VALID).json()
    assert result["status"] == "failed" and "missing" in result["message"]
    assert not result["is_demo"] and not result["hosts"]


def test_registered_device_discovery(client, monkeypatch):
    monkeypatch.setenv("LAB_TARGETS", "192.168.1.10")
    xml = b'<nmaprun><host><status state="up"/><address addr="192.168.1.10" addrtype="ipv4"/></host></nmaprun>'
    monkeypatch.setattr(subprocess, "run", Mock(return_value=Mock(stdout=xml)))
    result = client.post("/api/scans", json={
        **VALID, "target": "192.168.1.10", "profile": "host_discovery"
    }).json()
    assert result["host_count"] == 1 and result["open_port_count"] == 0
