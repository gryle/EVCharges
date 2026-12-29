import calendar
import datetime
import re
from decimal import Decimal
from typing import Annotated, Self

from pydantic import (
    AfterValidator,
    BaseModel,
    BeforeValidator,
    ConfigDict,
    Field,
    PlainSerializer,
    StringConstraints,
    computed_field,
    model_validator,
)
from sqlalchemy import ColumnElement

from app.models import MOBIE, Charge


def canonical_network(value: str) -> str:
    """Store every spelling of Mobi.e the same way, since the CEME rule depends on it."""
    return MOBIE if value.lower().replace(".", "") == "mobie" else value


def blank_to_none(value: object) -> object:
    return None if isinstance(value, str) and not value.strip() else value


def cost_per_kwh(cost: Decimal, kwh: Decimal) -> Decimal | None:
    return (cost / kwh).quantize(Decimal("0.0001")) if kwh else None


def parse_month(value: object) -> object:
    """Read YYYY-MM as the first day of that month."""
    if isinstance(value, str) and re.fullmatch(r"[0-9]{4}-[0-9]{2}", value):
        return f"{value}-01"
    raise ValueError("O mês tem de ter o formato AAAA-MM")


# A month is a date (always day 1) in Python and YYYY-MM in the API.
MonthOut = Annotated[
    datetime.date, PlainSerializer(lambda month: month.isoformat()[:7], return_type=str)
]
Month = Annotated[
    MonthOut,
    BeforeValidator(parse_month),
    Field(ge=datetime.date(2000, 1, 1), lt=datetime.date(2100, 1, 1)),
]


class ChargeIn(BaseModel):
    date: datetime.date
    kwh: Annotated[Decimal, Field(gt=0, max_digits=8, decimal_places=3)]
    cost: Annotated[Decimal, Field(ge=0, max_digits=8, decimal_places=2)]
    location: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)]
    network: Annotated[
        str,
        StringConstraints(strip_whitespace=True, min_length=1, max_length=100),
        AfterValidator(canonical_network),
    ]
    ceme_card: Annotated[
        Annotated[str, StringConstraints(strip_whitespace=True, max_length=100)] | None,
        BeforeValidator(blank_to_none),
    ] = None
    comments: Annotated[
        Annotated[str, StringConstraints(strip_whitespace=True, max_length=1000)] | None,
        BeforeValidator(blank_to_none),
    ] = None

    @model_validator(mode="after")
    def ceme_card_only_on_mobie(self) -> Self:
        if self.ceme_card is not None and self.network != MOBIE:
            raise ValueError(f"O cartão CEME só se aplica à rede {MOBIE}")
        return self


class ChargeOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    date: datetime.date
    kwh: Decimal
    cost: Decimal
    location: str
    network: str
    ceme_card: str | None
    comments: str | None

    @computed_field
    @property
    def cost_per_kwh(self) -> Decimal | None:
        return cost_per_kwh(self.cost, self.kwh)


class ChargePage(BaseModel):
    items: list[ChargeOut]
    total: int


class ChargeOptions(BaseModel):
    months: list[str]
    locations: list[str]
    networks: list[str]
    ceme_cards: list[str]


class BudgetIn(BaseModel):
    ceme_card: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)
    ]
    start_month: Month
    monthly_amount: Annotated[Decimal, Field(ge=0, max_digits=8, decimal_places=2)]


class BudgetOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    ceme_card: str
    start_month: MonthOut
    monthly_amount: Decimal


class MonthStats(BaseModel):
    month: MonthOut
    kwh: Decimal
    cost: Decimal
    cost_per_kwh: Decimal | None  # None without charges
    budget_remaining: Decimal | None  # None when no budget applies


class BudgetStatus(BaseModel):
    ceme_card: str
    monthly_amount: Decimal
    carried_over: Decimal  # negative after a month that exceeded the budget
    spent: Decimal
    remaining: Decimal  # negative when exceeded


class Stats(BaseModel):
    # In the requested month or, without one, in all of them.
    kwh: Decimal
    cost: Decimal
    cost_per_kwh: Decimal | None
    all_time_cost_per_kwh: Decimal | None
    # The requested month or, without one, the current one.
    budget_month: MonthOut
    budget_remaining: Decimal | None
    budgets: list[BudgetStatus]
    months: list[MonthStats]  # newest first


class ChargeFilters(BaseModel):
    month: Annotated[str, Field(pattern=r"^[1-9][0-9]{3}-(0[1-9]|1[0-2])$")] | None = None
    location: str | None = None
    network: str | None = None
    ceme_card: str | None = None

    def conditions(self) -> list[ColumnElement[bool]]:
        conditions = [
            getattr(Charge, name) == value
            for name in ("location", "network", "ceme_card")
            if (value := getattr(self, name)) is not None
        ]
        if self.month is not None:
            first = datetime.date.fromisoformat(f"{self.month}-01")
            last = first.replace(day=calendar.monthrange(first.year, first.month)[1])
            conditions.append(Charge.date.between(first, last))
        return conditions


class ChargeQuery(ChargeFilters):
    limit: Annotated[int, Field(ge=1, le=200)] = 50
    offset: Annotated[int, Field(ge=0, le=2**31 - 1)] = 0


class RowError(BaseModel):
    line: int
    message: str


class ImportReport(BaseModel):
    new: int
    duplicates: int
    errors: list[RowError]
