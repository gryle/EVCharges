from fastapi import FastAPI, HTTPException, status
from sqlalchemy import select, text

from app import budgets, stats
from app.db import SessionDep
from app.models import Charge
from app.schemas import ChargeIn, ChargeOptions, ChargeOut

app = FastAPI(title="EVCharges", docs_url="/api/docs", openapi_url="/api/openapi.json")
app.include_router(budgets.router)
app.include_router(stats.router)


def get_or_404(session: SessionDep, charge_id: int) -> Charge:
    charge = session.get(Charge, charge_id)
    if charge is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Carregamento não encontrado")
    return charge


@app.get("/api/health")
def health(session: SessionDep) -> dict[str, str]:
    session.execute(text("SELECT 1"))
    return {"status": "ok"}


@app.get("/api/charges", response_model=list[ChargeOut])
def list_charges(session: SessionDep):
    return session.scalars(select(Charge).order_by(Charge.date.desc(), Charge.id.desc())).all()


@app.get("/api/charges/options", response_model=ChargeOptions)
def list_options(session: SessionDep):
    def distinct(column):
        query = select(column).where(column.is_not(None)).distinct().order_by(column)
        return session.scalars(query).all()

    return {
        "locations": distinct(Charge.location),
        "networks": distinct(Charge.network),
        "ceme_cards": distinct(Charge.ceme_card),
    }


@app.post("/api/charges", response_model=ChargeOut, status_code=status.HTTP_201_CREATED)
def create_charge(data: ChargeIn, session: SessionDep):
    charge = Charge(**data.model_dump())
    session.add(charge)
    session.commit()
    return charge


@app.put("/api/charges/{charge_id}", response_model=ChargeOut)
def update_charge(charge_id: int, data: ChargeIn, session: SessionDep):
    charge = get_or_404(session, charge_id)
    for field, value in data.model_dump().items():
        setattr(charge, field, value)
    session.commit()
    return charge


@app.delete("/api/charges/{charge_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_charge(charge_id: int, session: SessionDep) -> None:
    session.delete(get_or_404(session, charge_id))
    session.commit()
