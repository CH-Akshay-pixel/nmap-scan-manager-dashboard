"""Parse trusted local Nmap output or the bundled fixture, never remote uploads."""
import xml.etree.ElementTree as ET

from .models import Host, Port
from .scanner import ScanError


def parse_xml(data: bytes) -> list[Host]:
    if len(data) > 4_000_000 or b"<!ENTITY" in data.upper():
        raise ScanError("Unsupported XML size or declaration.")
    try:
        root = ET.fromstring(data)
        if root.tag != "nmaprun" or root.find("runstats/finished[@exit='error']") is not None:
            raise ScanError("Nmap did not return a successful report.")

        hosts = []
        for node in root.findall("host"):
            if node.find("status[@state='up']") is None:
                continue
            address = node.find("address[@addrtype='ipv4']")
            if address is None:
                continue
            name = node.find("hostnames/hostname")
            match = node.find("os/osmatch")
            host = Host(
                address=address.attrib["addr"],
                hostname=name.get("name") if name is not None else None,
                os_name=match.get("name") if match is not None else None,
            )
            for entry in node.findall("ports/port"):
                if entry.find("state[@state='open']") is None:
                    continue
                service = entry.find("service")
                attrs = service.attrib if service is not None else {}
                label = attrs.get("name") or "unknown"
                if label == "http" and attrs.get("tunnel") == "ssl":
                    label = "https"
                host.ports.append(Port(
                    number=int(entry.attrib["portid"]), protocol=entry.attrib["protocol"],
                    service=label, product=attrs.get("product"), version=attrs.get("version")
                ))
                if not host.os_name:
                    host.os_name = attrs.get("ostype")
            hosts.append(host)
        return hosts
    except (ET.ParseError, KeyError, ValueError) as exc:
        raise ScanError("Could not parse the Nmap report.") from exc
