from datetime import datetime, timezone
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

from .scanner import Profile, validate_target


class ScanRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    target: str = Field(max_length=15)
    profile: Profile
    authorized: Literal[True]

    _target = field_validator("target")(validate_target)

    @field_validator("authorized", mode="before")
    @classmethod
    def require_checkbox(cls, value):
        if value is not True:
            raise ValueError("Confirm authorization before scanning.")
        return value


class PortOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    number: int
    protocol: str
    service: str
    product: str | None
    version: str | None


class HostOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    address: str
    hostname: str | None
    os_name: str | None
    ports: list[PortOut]


class Summary(BaseModel):
    id: int
    target: str
    profile: str
    created_at: datetime
    status: str
    is_demo: bool
    message: str | None
    host_count: int
    open_port_count: int

    @field_validator("created_at")
    @classmethod
    def as_utc(cls, value):
        # SQLite drops the timezone on read. All stored timestamps are UTC.
        return value if value.tzinfo else value.replace(tzinfo=timezone.utc)


class Details(Summary):
    hosts: list[HostOut]


class Count(BaseModel):
    name: str
    count: int


class Stats(BaseModel):
    total_scans: int
    unique_hosts: int
    open_ports: int
    most_common_service: str | None
    top_open_ports: list[Count]
    common_services: list[Count]
    demo_scans: int
