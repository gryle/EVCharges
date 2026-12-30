from typing import Annotated

from fastapi import Body, FastAPI, HTTPException, Query, Response, status
from sqlalchemy import func, select, text, update

from app import auth, budgets, stats, vehicles
from app.auth import CurrentUser
from app.csv_export import export_charges
from app.csv_import import import_charges
from app.db import SessionDep
from app.models import Charge, User, Vehicle
from app.schemas import (
    ChargeFilters,
    ChargeIn,
    ChargeOptions,
    ChargeOut,
    ChargePage,
    ChargeQuery,
    ImportReport,
    VehicleChoice,
)
from app.vehicles import check_vehicle

app = FastAPI(title="EVCharges", docs_url="/api/docs", openapi_url="/api/openapi.json")
app.include_router(auth.router)
app.include_router(vehicles.router)
app.include_router(budgets.router)
app.include_router(stats.router)


def get_or_404(session: SessionDep, user: User, charge_id: int) -> Charge:
    charge = session.scalar(select(Charge).where(Charge.id == charge_id, Charge.user_id == user.id))
    if charge is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Carregamento não encontrado")
    return charge


@app.get("/api/health")
def health(session: SessionDep) -> dict[str, str]:
    session.execute(text("SELECT 1"))
    return {"status": "ok"}


@app.get("/api/charges", response_model=ChargePage)
def list_charges(query: Annotated[ChargeQuery, Query()], session: SessionDep, user: CurrentUser):
    conditions = query.conditions(user)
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
def list_charge_options(session: SessionDep, user: CurrentUser):
    """Every value in use, for the filters and the form suggestions."""

    def distinct(column):
        return session.scalars(
            select(column).where(Charge.user_id == user.id, column.is_not(None)).distinct()
        ).all()

    return {
        "months": sorted(distinct(func.to_char(Charge.date, "YYYY-MM")), reverse=True),
        "locations": sorted(distinct(Charge.location)),
        "networks": sorted(distinct(Charge.network)),
        "ceme_cards": sorted(distinct(Charge.ceme_card)),
        "without_vehicle": session.scalar(
            select(func.count())
            .select_from(Charge)
            .where(Charge.user_id == user.id, Charge.vehicle_id.is_(None))
        ),
    }


@app.get("/api/charges/export", response_class=Response)
def export_csv(
    filters: Annotated[ChargeFilters, Query()], session: SessionDep, user: CurrentUser
) -> Response:
    """Every charge that matches the filters, oldest first so that importing keeps their order."""
    charges = session.scalars(
        select(Charge).where(*filters.conditions(user)).order_by(Charge.date, Charge.id)
    )
    plates = session.execute(select(Vehicle.id, Vehicle.plate).where(Vehicle.user_id == user.id))
    return Response(
        export_charges(charges, {vehicle_id: plate for vehicle_id, plate in plates}),
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="carregamentos.csv"'},
    )


@app.post("/api/charges", response_model=ChargeOut, status_code=status.HTTP_201_CREATED)
def create_charge(data: ChargeIn, session: SessionDep, user: CurrentUser):
    check_vehicle(session, user, data.vehicle_id)
    charge = Charge(user_id=user.id, **data.model_dump())
    session.add(charge)
    session.commit()
    return charge


@app.post("/api/charges/assign-vehicle", status_code=status.HTTP_204_NO_CONTENT)
def assign_vehicle(data: VehicleChoice, session: SessionDep, user: CurrentUser) -> None:
    """Give a vehicle to every charge without one, from before there were vehicles."""
    check_vehicle(session, user, data.vehicle_id)
    session.execute(
        update(Charge)
        .where(Charge.user_id == user.id, Charge.vehicle_id.is_(None))
        .values(vehicle_id=data.vehicle_id)
    )
    session.commit()


@app.post("/api/charges/import")
def import_csv(
    session: SessionDep,
    user: CurrentUser,
    response: Response,
    content: Annotated[bytes, Body(media_type="text/csv")] = b"",
    dry_run: bool = False,
    vehicle_id: int | None = None,
) -> ImportReport:
    """With dry_run, only reports what the import would do. A file with errors imports nothing.

    `vehicle_id` is the vehicle of the rows without a plate.
    """
    if vehicle_id is not None:
        check_vehicle(session, user, vehicle_id)
    report = import_charges(session, user, content, vehicle_id=vehicle_id, dry_run=dry_run)
    if report.errors and not dry_run:
        response.status_code = status.HTTP_422_UNPROCESSABLE_CONTENT
    return report


@app.put("/api/charges/{charge_id}", response_model=ChargeOut)
def update_charge(charge_id: int, data: ChargeIn, session: SessionDep, user: CurrentUser):
    charge = get_or_404(session, user, charge_id)
    check_vehicle(session, user, data.vehicle_id)
    for field, value in data.model_dump().items():
        setattr(charge, field, value)
    session.commit()
    return charge


@app.delete("/api/charges/{charge_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_charge(charge_id: int, session: SessionDep, user: CurrentUser) -> None:
    session.delete(get_or_404(session, user, charge_id))
    session.commit()
