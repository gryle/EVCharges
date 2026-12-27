from fastapi import APIRouter, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.db import SessionDep
from app.models import CemeBudget
from app.schemas import BudgetIn, BudgetOut

router = APIRouter(prefix="/api/budgets")


def get_or_404(session: SessionDep, budget_id: int) -> CemeBudget:
    budget = session.get(CemeBudget, budget_id)
    if budget is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Plafond não encontrado")
    return budget


def commit(session: SessionDep) -> None:
    # The input is already validated, so only the unique card and month can fail here.
    try:
        session.commit()
    except IntegrityError as error:
        raise HTTPException(
            status.HTTP_409_CONFLICT, "Já existe um plafond para este cartão a partir desse mês"
        ) from error


@router.get("", response_model=list[BudgetOut])
def list_budgets(session: SessionDep):
    return session.scalars(
        select(CemeBudget).order_by(CemeBudget.ceme_card, CemeBudget.start_month.desc())
    ).all()


@router.post("", response_model=BudgetOut, status_code=status.HTTP_201_CREATED)
def create_budget(data: BudgetIn, session: SessionDep):
    budget = CemeBudget(**dict(data))
    session.add(budget)
    commit(session)
    return budget


@router.put("/{budget_id}", response_model=BudgetOut)
def update_budget(budget_id: int, data: BudgetIn, session: SessionDep):
    budget = get_or_404(session, budget_id)
    for field, value in data:
        setattr(budget, field, value)
    commit(session)
    return budget


@router.delete("/{budget_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_budget(budget_id: int, session: SessionDep) -> None:
    session.delete(get_or_404(session, budget_id))
    session.commit()
