import calendar
import datetime
from decimal import Decimal
from typing import Annotated, Self

from pydantic import (
    AfterValidator,
    BaseModel,
    BeforeValidator,
    ConfigDict,
    Field,
    StringConstraints,
    model_validator,
)
from sqlalchemy import ColumnElement

from app.models import MOBIE, Charge


def canonical_network(value: str) -> str:
    """Store every spelling of Mobi.e the same way, since the CEME rule depends on it."""
    return MOBIE if value.lower().replace(".", "") == "mobie" else value


def blank_to_none(value: object) -> object:
    return None if isinstance(value, str) and not value.strip() else value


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


class ChargePage(BaseModel):
    items: list[ChargeOut]
    total: int


class ChargeOptions(BaseModel):
    months: list[str]
    locations: list[str]
    networks: list[str]
    ceme_cards: list[str]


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
