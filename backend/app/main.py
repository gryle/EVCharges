from typing import Annotated

from fastapi import Body, FastAPI, HTTPException, Query, Response, status
from sqlalchemy import func, select, text

from app import budgets, stats
from app.csv_export import export_charges
from app.csv_import import import_charges
from app.db import SessionDep
from app.models import Charge
from app.schemas import (
    ChargeFilters,
    ChargeIn,
    ChargeOptions,
    ChargeOut,
    ChargePage,
    ChargeQuery,
    ImportReport,
)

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


@app.get("/api/charges", response_model=ChargePage)
def list_charges(query: Annotated[ChargeQuery, Query()], session: SessionDep):
    conditions = query.conditions()
    page = (
        select(Charge)
        .where(*conditions)
        .order_by(Charge.date.desc(), Charge.id.desc())
        .limit(query.limit)
        .offset(query.offset)
    )
    return {
        "items": session.scalars(page).all(),
        "total": session.scalar(select(func.count()).select_from(Charge).where(*conditions)),
    }


@app.get("/api/charges/options", response_model=ChargeOptions)
def list_charge_options(session: SessionDep):
    """Every value in use, for the filters and the form suggestions."""

    def distinct(column):
        return session.scalars(select(column).where(column.is_not(None)).distinct()).all()

    return {
        "months": sorted(distinct(func.to_char(Charge.date, "YYYY-MM")), reverse=True),
        "locations": sorted(distinct(Charge.location)),
        "networks": sorted(distinct(Charge.network)),
        "ceme_cards": sorted(distinct(Charge.ceme_card)),
    }


@app.get("/api/charges/export", response_class=Response)
def export_csv(filters: Annotated[ChargeFilters, Query()], session: SessionDep) -> Response:
    """Every charge that matches the filters, oldest first so that importing keeps their order."""
    charges = session.scalars(
        select(Charge).where(*filters.conditions()).order_by(Charge.date, Charge.id)
    )
    return Response(
        export_charges(charges),
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="carregamentos.csv"'},
    )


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
