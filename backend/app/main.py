from typing import Annotated

from fastapi import Body, FastAPI, HTTPException, Response, status
from sqlalchemy import select, text

from app.csv_import import import_charges
from app.db import SessionDep
from app.models import Charge
from app.schemas import ChargeIn, ChargeOut, ImportReport

app = FastAPI(title="EVCharges", docs_url="/api/docs", openapi_url="/api/openapi.json")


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


@app.post("/api/charges", response_model=ChargeOut, status_code=status.HTTP_201_CREATED)
def create_charge(data: ChargeIn, session: SessionDep):
    charge = Charge(**data.model_dump())
    session.add(charge)
    session.commit()
    return charge


@app.post("/api/charges/import")
def import_csv(
    session: SessionDep,
    response: Response,
    content: Annotated[bytes, Body(media_type="text/csv")] = b"",
    dry_run: bool = False,
) -> ImportReport:
    """With dry_run, only reports what the import would do. A file with errors imports nothing."""
    report = import_charges(session, content, dry_run=dry_run)
    if report.errors and not dry_run:
        response.status_code = status.HTTP_422_UNPROCESSABLE_CONTENT
    return report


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
