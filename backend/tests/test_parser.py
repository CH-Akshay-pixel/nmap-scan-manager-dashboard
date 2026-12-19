import pytest

from app.main import SAMPLE
from app.parser import parse_xml
from app.scanner import ScanError


def test_sample_report():
    hosts = parse_xml(SAMPLE.read_bytes())
    assert len(hosts) == 6
    assert sum(len(h.ports) for h in hosts) == 21
    assert hosts[0].address == "192.0.2.10"
    assert hosts[0].hostname == "gateway.lab"
    assert hosts[0].os_name == "Linux 6.x"
    assert [p.number for p in hosts[0].ports] == [22, 53, 80, 443]
    ssh = hosts[0].ports[0]
    assert (ssh.protocol, ssh.service, ssh.product, ssh.version) == ("tcp", "ssh", "OpenSSH", "9.6p1")
    assert not any(p.number == 23 for h in hosts for p in h.ports)


def test_no_version_or_hostname():
    xml = b"""<nmaprun><host><status state="up"/><address addrtype="ipv4" addr="127.0.0.1"/>
    <ports><port protocol="tcp" portid="80"><state state="open"/></port>
    <port protocol="udp" portid="53"><state state="open|filtered"/></port></ports></host></nmaprun>"""
    host, = parse_xml(xml)
    assert host.os_name is None and host.hostname is None
    port, = host.ports
    assert port.service == "unknown" and port.version is None


@pytest.mark.parametrize("xml", [b"<bad", b"<root/>", b'<nmaprun><runstats><finished exit="error"/></runstats></nmaprun>'])
def test_bad_report(xml):
    with pytest.raises(ScanError):
        parse_xml(xml)
