import subprocess
from unittest.mock import Mock

import pytest

from app.scanner import Profile, ScanError, run_scan, validate_target


@pytest.mark.parametrize("address", [
    "127.0.0.1", "192.168.1.10", "10.0.2.3", "172.16.0.5", "172.31.255.253",
])
def test_single_device_allowed(address):
    assert validate_target(address) == address


def test_localhost_is_normalized():
    assert validate_target("localhost") == "127.0.0.1"


@pytest.mark.parametrize("address", [
    "8.8.8.8", "127.0.0.1; whoami", "$(id)", "127.0.0.2", "0.0.0.0", "169.254.1.1",
    "172.15.0.1", "172.32.0.1", "192.168.0.0/24", "127.0.0.1 -p 80", "server.lab",
    "::1", "127.1", "192.168.1.10\n", "100.64.1.1", "192.0.2.4",
])
def test_disallowed_targets(address):
    with pytest.raises(ValueError):
        validate_target(address)


@pytest.mark.parametrize(("profile", "flags"), [
    (Profile.quick_tcp, ["-sT", "--top-ports", "100", "-T4"]),
    (Profile.service_version, ["-sV", "--top-ports", "50", "-T4"]),
    (Profile.host_discovery, ["-sn"]),
])
def test_subprocess_is_a_fixed_list(monkeypatch, profile, flags):
    run = Mock(return_value=Mock(stdout=b"ok"))
    monkeypatch.setattr(subprocess, "run", run)
    assert run_scan("localhost", profile) == b"ok"
    run.assert_called_once_with(
        ["nmap", *flags, "-n", "-oX", "-", "127.0.0.1"],
        shell=False, capture_output=True, timeout=90, check=True
    )


def test_unregistered_private_device(monkeypatch):
    run = Mock()
    monkeypatch.setattr(subprocess, "run", run)
    with pytest.raises(ScanError):
        run_scan("192.168.1.10", Profile.quick_tcp)
    run.assert_not_called()
