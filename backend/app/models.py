import datetime
from decimal import Decimal

from sqlalchemy import CheckConstraint, Numeric, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.db import Base

MOBIE = "Mobi.e"


class Charge(Base):
    __tablename__ = "charges"
    __table_args__ = (
        CheckConstraint("kwh > 0", name="ck_charges_kwh_positive"),
        CheckConstraint("cost >= 0", name="ck_charges_cost_not_negative"),
        CheckConstraint(
            f"ceme_card IS NULL OR network = '{MOBIE}'", name="ck_charges_ceme_only_mobie"
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    date: Mapped[datetime.date] = mapped_column(index=True)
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
        UniqueConstraint("ceme_card", "start_month", name="uq_ceme_budgets_card_month"),
        CheckConstraint("monthly_amount >= 0", name="ck_ceme_budgets_amount_not_negative"),
        CheckConstraint(
            "EXTRACT(day FROM start_month) = 1", name="ck_ceme_budgets_first_day_of_month"
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    ceme_card: Mapped[str] = mapped_column(String(100))
    start_month: Mapped[datetime.date]
    monthly_amount: Mapped[Decimal] = mapped_column(Numeric(8, 2))
