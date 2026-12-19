"""One authorized lab device per run. No command strings or custom Nmap flags."""
import ipaddress
import os
import subprocess
from enum import Enum
from threading import BoundedSemaphore


class Profile(str, Enum):
    quick_tcp = "quick_tcp"
    service_version = "service_version"
    host_discovery = "host_discovery"


FLAGS = {
    Profile.quick_tcp: ("-sT", "--top-ports", "100", "-T4"),
    Profile.service_version: ("-sV", "--top-ports", "50", "-T4"),
    Profile.host_discovery: ("-sn",),
}
LAB_NETWORKS = tuple(map(ipaddress.IPv4Network, (
    "10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16"
)))
LOOPBACK = "127.0.0.1"
scan_slot = BoundedSemaphore(1)


class ScanError(Exception):
    """An operational error safe to show to the user."""


def validate_target(value: str) -> str:
    if value in ("localhost", LOOPBACK):
        return LOOPBACK
    try:
        address = ipaddress.IPv4Address(value)
    except ipaddress.AddressValueError as exc:
        raise ValueError("Use localhost or one IPv4 address. Names and ranges are disabled.") from exc
    if not any(address in network for network in LAB_NETWORKS):
        raise ValueError("Only 127.0.0.1 and private RFC1918 lab addresses are allowed.")
    return str(address)


def registered(target: str) -> bool:
    """Restrict private addresses to devices the operator explicitly registered."""
    return target == LOOPBACK or target in {
        ip.strip() for ip in os.getenv("LAB_TARGETS", "").split(",")
    }


def run_scan(target: str, profile: Profile) -> bytes:
    target = validate_target(target)
    if not registered(target):
        raise ScanError("This device is not registered in LAB_TARGETS.")
    # -n prevents reverse DNS queries. The profile and destination are separate arguments.
    command = ["nmap", *FLAGS[profile], "-n", "-oX", "-", target]
    try:
        result = subprocess.run(
            command, shell=False, capture_output=True, timeout=90, check=True
        )
    except FileNotFoundError as exc:
        raise ScanError("Nmap is missing. Install it on the backend or load a demo scan.") from exc
    except subprocess.TimeoutExpired as exc:
        raise ScanError("Nmap exceeded the 90-second limit.") from exc
    except (subprocess.CalledProcessError, OSError) as exc:
        raise ScanError("Nmap failed. Check the backend installation and permissions.") from exc
    return result.stdout
