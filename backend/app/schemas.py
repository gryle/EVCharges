import calendar
import datetime
import re
import unicodedata
from decimal import Decimal
from typing import Annotated, Literal, Self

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

from app.models import MOBIE, Charge, User


def canonical_network(value: str) -> str:
    """Store every spelling of Mobi.e the same way, since the CEME rule depends on it."""
    return MOBIE if value.lower().replace(".", "") == "mobie" else value


def canonical_plate(value: str) -> str:
    """Portuguese plates become AA-00-AA however they are typed; others are only tidied up."""
    plate = " ".join(value.upper().split())
    compact = re.sub(r"[ -]", "", plate)
    if re.fullmatch(r"([A-Z]{2}|[0-9]{2}){3}", compact):
        return "-".join((compact[:2], compact[2:4], compact[4:]))
    return plate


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


# Normalised because devices differ in how they type accented letters.
Password = Annotated[
    str,
    Field(max_length=200),
    AfterValidator(lambda password: unicodedata.normalize("NFKC", password)),
]
NewPassword = Annotated[Password, Field(min_length=8)]


class Credentials(BaseModel):
    username: Annotated[
        str,
        StringConstraints(
            strip_whitespace=True,
            to_lower=True,
            min_length=3,
            max_length=100,
            pattern=r"^[\w.@+-]+$",
        ),
    ]
    password: NewPassword


class PasswordChange(BaseModel):
    current_password: Password
    new_password: NewPassword


# The same as LANGUAGES in frontend/src/i18n.tsx.
Language = Literal["pt", "en", "es", "fr", "de"]


class LanguageChoice(BaseModel):
    language: Language


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    username: str
    language: Language | None  # None until the user chooses one


class AuthStatus(BaseModel):
    user: UserOut | None
    setup_required: bool  # there are no users yet
    registration_open: bool


class VehicleIn(BaseModel):
    brand: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]
    model: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]
    plate: Annotated[
        str,
        StringConstraints(strip_whitespace=True, min_length=1, max_length=20),
        AfterValidator(canonical_plate),
    ]


class VehicleOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    brand: str
    model: str
    plate: str


class VehicleChoice(BaseModel):
    vehicle_id: int


class ChargeIn(BaseModel):
    vehicle_id: int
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
    vehicle_id: int | None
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
    without_vehicle: int  # how many charges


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

    def conditions(self, user: User) -> list[ColumnElement[bool]]:
        conditions = [Charge.user_id == user.id]
        conditions += [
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


class Problem(BaseModel):
    """What is wrong with an imported file, as a code that the frontend translates."""

    code: Literal[
        # The field of a row that is missing or invalid.
        "vehicle_id",
        "date",
        "kwh",
        "cost",
        "location",
        "network",
        "ceme_card",
        "comments",
        # Other problems of a row.
        "ceme_card_network",
        "extra_columns",
        # Problems of the whole file.
        "quotes",
        "empty",
        "only_header",
        "not_text",
        "unknown_column",
        "repeated_column",
        "missing_columns",
    ]
    columns: str = ""  # the names of the columns, in the last three


class RowError(BaseModel):
    line: int
    problems: list[Problem]


class ImportReport(BaseModel):
    new: int
    duplicates: int
    errors: list[RowError]
