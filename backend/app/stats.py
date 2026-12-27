"""Monthly statistics and the balance of the CEME budgets, always computed from the charges."""

import datetime
from collections import defaultdict
from decimal import Decimal

from fastapi import APIRouter
from sqlalchemy import extract, func, select

from app.db import SessionDep
from app.models import MOBIE, CemeBudget, Charge
from app.schemas import BudgetStatus, Month, MonthStats, Stats

router = APIRouter()

MONTHS_SHOWN = 12
ZERO = Decimal("0.00")

# Months are counted from year 0, so that they can be compared and iterated as integers.
CHARGE_MONTH = extract("year", Charge.date) * 12 + extract("month", Charge.date) - 1


def month_number(month: datetime.date) -> int:
    return month.year * 12 + month.month - 1


def month_date(number: int) -> datetime.date:
    return datetime.date(number // 12, number % 12 + 1, 1)


def cost_per_kwh(cost: Decimal, kwh: Decimal) -> Decimal | None:
    return (cost / kwh).quantize(Decimal("0.0001")) if kwh else None


def budget_history(
    card: str, amounts: dict[int, Decimal], spent: dict[int, Decimal], last: int
) -> dict[int, BudgetStatus]:
    """Balance of a card in each month, from its first budget to `last`.

    What is left of a month carries over to the next one. What exceeds the budget does not: the
    next month starts with its full amount.
    """
    history = {}
    amount = remaining = ZERO
    for month in range(min(amounts), last + 1):
        amount = amounts.get(month, amount)
        carried_over = remaining
        month_spent = spent.get(month, ZERO)
        balance = carried_over + amount - month_spent
        remaining = max(balance, ZERO)
        history[month] = BudgetStatus(
            ceme_card=card,
            monthly_amount=amount,
            carried_over=carried_over,
            spent=month_spent,
            remaining=remaining,
            exceeded=max(-balance, ZERO),
        )
    return history


def budget_histories(
    session: SessionDep, last: int, ceme_card: str | None
) -> list[dict[int, BudgetStatus]]:
    budgets = select(CemeBudget).order_by(CemeBudget.ceme_card)
    if ceme_card:
        budgets = budgets.where(CemeBudget.ceme_card == ceme_card)
    amounts: dict[str, dict[int, Decimal]] = defaultdict(dict)
    for budget in session.scalars(budgets):
        amounts[budget.ceme_card][month_number(budget.start_month)] = budget.monthly_amount

    spent: dict[str, dict[int, Decimal]] = defaultdict(dict)
    for card, month, cost in session.execute(
        select(Charge.ceme_card, CHARGE_MONTH, func.sum(Charge.cost))
        .where(Charge.ceme_card.in_(amounts))
        .group_by(Charge.ceme_card, CHARGE_MONTH)
    ):
        spent[card][int(month)] = cost

    return [budget_history(card, amounts[card], spent[card], last) for card in amounts]


@router.get("/api/stats", response_model=Stats)
def get_stats(
    session: SessionDep,
    month: Month,
    network: str | None = None,
    ceme_card: str | None = None,
    location: str | None = None,
):
    query = select(CHARGE_MONTH, func.sum(Charge.kwh), func.sum(Charge.cost)).group_by(CHARGE_MONTH)
    if network:
        query = query.where(Charge.network == network)
    if ceme_card:
        query = query.where(Charge.ceme_card == ceme_card)
    if location:
        query = query.where(Charge.location == location)
    totals = {int(number): (kwh, cost) for number, kwh, cost in session.execute(query)}

    # A budget belongs to the card, so it counts all its charges whatever the location filter.
    last = month_number(month)
    applies = not network or network == MOBIE
    histories = budget_histories(session, last, ceme_card) if applies else []

    months = []
    for number in range(last, last - MONTHS_SHOWN, -1):
        kwh, cost = totals.get(number, (Decimal("0.000"), ZERO))
        balances = [history[number].remaining for history in histories if number in history]
        months.append(
            MonthStats(
                month=month_date(number),
                kwh=kwh,
                cost=cost,
                cost_per_kwh=cost_per_kwh(cost, kwh),
                budget_remaining=sum(balances, ZERO) if balances else None,
            )
        )

    return Stats(
        months=months,
        all_time_cost_per_kwh=cost_per_kwh(
            sum((cost for _, cost in totals.values()), ZERO),
            sum((kwh for kwh, _ in totals.values()), ZERO),
        ),
        budgets=[history[last] for history in histories if last in history],
    )
