import datetime
from decimal import Decimal

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    ForeignKeyConstraint,
    Index,
    Numeric,
    String,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.db import Base

MOBIE = "Mobi.e"


class User(Base):
    __tablename__ = "users"
    __table_args__ = (UniqueConstraint("username", name="uq_users_username"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    username: Mapped[str] = mapped_column(String(100))
    password_hash: Mapped[str] = mapped_column(String(200))
    # Without one, the frontend follows the browser.
    language: Mapped[str | None] = mapped_column(String(2))


class UserSession(Base):
    """A login. The token itself is only in the browser's cookie."""

    __tablename__ = "user_sessions"

    token_hash: Mapped[str] = mapped_column(String(64), primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", name="fk_user_sessions_user"))
    expires_at: Mapped[datetime.datetime] = mapped_column(DateTime(timezone=True))


class Vehicle(Base):
    __tablename__ = "vehicles"
    __table_args__ = (
        UniqueConstraint("user_id", "plate", name="uq_vehicles_user_plate"),
        # For the foreign key of the charges.
        UniqueConstraint("id", "user_id", name="uq_vehicles_id_user"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", name="fk_vehicles_user"))
    brand: Mapped[str] = mapped_column(String(100))
    model: Mapped[str] = mapped_column(String(100))
    plate: Mapped[str] = mapped_column(String(20))


class Charge(Base):
    __tablename__ = "charges"
    __table_args__ = (
        CheckConstraint("kwh > 0", name="ck_charges_kwh_positive"),
        CheckConstraint("cost >= 0", name="ck_charges_cost_not_negative"),
        CheckConstraint(
            f"ceme_card IS NULL OR network = '{MOBIE}'", name="ck_charges_ceme_only_mobie"
        ),
        # Together, so that a charge can only have a vehicle of its own user.
        ForeignKeyConstraint(
            ["vehicle_id", "user_id"],
            ["vehicles.id", "vehicles.user_id"],
            name="fk_charges_vehicle_of_user",
        ),
        Index("ix_charges_user_date", "user_id", "date"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    # Only charges from before there were users have no user (until the first one registers) or no
    # vehicle (until the user chooses it).
    user_id: Mapped[int | None] = mapped_column(ForeignKey("users.id", name="fk_charges_user"))
    vehicle_id: Mapped[int | None]
    date: Mapped[datetime.date]
    kwh: Mapped[Decimal] = mapped_column(Numeric(8, 3))
    cost: Mapped[Decimal] = mapped_column(Numeric(8, 2))
    location: Mapped[str] = mapped_column(String(200))
    network: Mapped[str] = mapped_column(String(100))
    ceme_card: Mapped[str | None] = mapped_column(String(100))
    comments: Mapped[str | None] = mapped_column(String(1000))


class CemeBudget(Base):
    """Monthly allowance of a CEME card, valid from `start_month` until the card's next entry."""

    __tablename__ = "ceme_budgets"
    __table_args__ = (
        UniqueConstraint(
            "user_id", "ceme_card", "start_month", name="uq_ceme_budgets_user_card_month"
        ),
        CheckConstraint("monthly_amount >= 0", name="ck_ceme_budgets_amount_not_negative"),
        CheckConstraint(
            "EXTRACT(day FROM start_month) = 1", name="ck_ceme_budgets_first_day_of_month"
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    # None as in Charge.
    user_id: Mapped[int | None] = mapped_column(ForeignKey("users.id", name="fk_ceme_budgets_user"))
    ceme_card: Mapped[str] = mapped_column(String(100))
    start_month: Mapped[datetime.date]
    monthly_amount: Mapped[Decimal] = mapped_column(Numeric(8, 2))
