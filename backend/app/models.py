from datetime import datetime, timezone

from sqlalchemy import DateTime, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .database import Base


class Scan(Base):
    __tablename__ = "scans"

    id: Mapped[int] = mapped_column(primary_key=True)
    target: Mapped[str]
    profile: Mapped[str]
    status: Mapped[str]
    is_demo: Mapped[bool]
    message: Mapped[str | None]
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), index=True
    )
    hosts: Mapped[list["Host"]] = relationship(
        cascade="all, delete-orphan", passive_deletes=True, order_by="Host.id"
    )


class Host(Base):
    __tablename__ = "hosts"

    id: Mapped[int] = mapped_column(primary_key=True)
    scan_id: Mapped[int] = mapped_column(ForeignKey("scans.id", ondelete="CASCADE"), index=True)
    address: Mapped[str] = mapped_column(index=True)
    hostname: Mapped[str | None]
    os_name: Mapped[str | None]
    ports: Mapped[list["Port"]] = relationship(
        cascade="all, delete-orphan", passive_deletes=True, order_by="Port.number"
    )


class Port(Base):
    __tablename__ = "ports"

    id: Mapped[int] = mapped_column(primary_key=True)
    host_id: Mapped[int] = mapped_column(ForeignKey("hosts.id", ondelete="CASCADE"), index=True)
    number: Mapped[int]
    protocol: Mapped[str]
    service: Mapped[str]
    product: Mapped[str | None]
    version: Mapped[str | None]
