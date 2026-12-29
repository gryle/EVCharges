"""Monthly statistics and the balance of the CEME budgets, always computed from the charges."""

import datetime
from collections import defaultdict
from decimal import Decimal
from typing import Annotated

from fastapi import APIRouter, Query
from sqlalchemy import extract, func, select

from app.auth import CurrentUser
from app.db import SessionDep
from app.models import MOBIE, CemeBudget, Charge, User
from app.schemas import BudgetStatus, ChargeFilters, MonthStats, Stats, cost_per_kwh

router = APIRouter()

MONTHS_BEFORE = 11  # shown along with the selected month
ZERO = Decimal("0.00")

# Months are counted from year 0, so that they can be compared and iterated as integers.
CHARGE_MONTH = extract("year", Charge.date) * 12 + extract("month", Charge.date) - 1


def month_number(month: datetime.date) -> int:
    return month.year * 12 + month.month - 1


def month_date(number: int) -> datetime.date:
    return datetime.date(number // 12, number % 12 + 1, 1)


def budget_history(
    card: str, amounts: dict[int, Decimal], spent: dict[int, Decimal], last: int
) -> dict[int, BudgetStatus]:
    """Balance of a card in each month, from its first budget to `last`.

    The balance of a month carries over to the next one, whether it is money left or an excess.
    """
    history = {}
    amount = remaining = ZERO
    for month in range(min(amounts), last + 1):
        amount = amounts.get(month, amount)
        carried_over = remaining
        month_spent = spent.get(month, ZERO)
        remaining = carried_over + amount - month_spent
        history[month] = BudgetStatus(
            ceme_card=card,
            monthly_amount=amount,
            carried_over=carried_over,
            spent=month_spent,
            remaining=remaining,
        )
    return history


def budget_histories(
    session: SessionDep, user: User, last: int, ceme_card: str | None
) -> list[dict[int, BudgetStatus]]:
    budgets = select(CemeBudget).where(CemeBudget.user_id == user.id).order_by(CemeBudget.ceme_card)
    if ceme_card is not None:
        budgets = budgets.where(CemeBudget.ceme_card == ceme_card)
    amounts: dict[str, dict[int, Decimal]] = defaultdict(dict)
    for budget in session.scalars(budgets):
        amounts[budget.ceme_card][month_number(budget.start_month)] = budget.monthly_amount

    spent: dict[str, dict[int, Decimal]] = defaultdict(dict)
    for card, month, cost in session.execute(
        select(Charge.ceme_card, CHARGE_MONTH, func.sum(Charge.cost))
        .where(Charge.user_id == user.id, Charge.ceme_card.in_(amounts))
        .group_by(Charge.ceme_card, CHARGE_MONTH)
    ):
        spent[card][int(month)] = cost

    return [budget_history(card, amounts[card], spent[card], last) for card in amounts]


def current_month() -> int:
    return month_number(datetime.date.today())


@router.get("/api/stats", response_model=Stats)
def get_stats(filters: Annotated[ChargeFilters, Query()], session: SessionDep, user: CurrentUser):
    """Statistics of a month and the ones before it or, without a month, of all of them."""
    query = (
        select(CHARGE_MONTH, func.sum(Charge.kwh), func.sum(Charge.cost))
        .where(*filters.model_copy(update={"month": None}).conditions(user))
        .group_by(CHARGE_MONTH)
    )
    totals = {int(number): (kwh, cost) for number, kwh, cost in session.execute(query)}
    all_time_kwh = sum((kwh for kwh, _ in totals.values()), Decimal("0.000"))
    all_time_cost = sum((cost for _, cost in totals.values()), ZERO)

    if filters.month is not None:
        selected = last = month_number(datetime.date.fromisoformat(f"{filters.month}-01"))
        first = last - MONTHS_BEFORE
        kwh, cost = totals.get(selected, (Decimal("0.000"), ZERO))
    else:
        # The balances are today's, even if there are charges with a later date.
        selected = current_month()
        first, last = min([selected, *totals]), max([selected, *totals])
        kwh, cost = all_time_kwh, all_time_cost

    # A budget belongs to the card, so it counts all its charges whatever the location filter.
    applies = filters.network is None or filters.network == MOBIE
    histories = budget_histories(session, user, last, filters.ceme_card) if applies else []

    def budget_remaining(number: int) -> Decimal | None:
        balances = [history[number].remaining for history in histories if number in history]
        return sum(balances, ZERO) if balances else None

    def month_stats(number: int) -> MonthStats:
        kwh, cost = totals.get(number, (Decimal("0.000"), ZERO))
        return MonthStats(
            month=month_date(number),
            kwh=kwh,
            cost=cost,
            cost_per_kwh=cost_per_kwh(cost, kwh),
            budget_remaining=budget_remaining(number),
        )

    return Stats(
        kwh=kwh,
        cost=cost,
        cost_per_kwh=cost_per_kwh(cost, kwh),
        all_time_cost_per_kwh=cost_per_kwh(all_time_cost, all_time_kwh),
        budget_month=month_date(selected),
        budget_remaining=budget_remaining(selected),
        budgets=[history[selected] for history in histories if selected in history],
        months=[month_stats(number) for number in range(last, first - 1, -1)],
    )
