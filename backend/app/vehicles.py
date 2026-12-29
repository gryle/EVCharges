from fastapi import APIRouter, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.auth import CurrentUser
from app.db import SessionDep
from app.models import User, Vehicle
from app.schemas import VehicleIn, VehicleOut

router = APIRouter(prefix="/api/vehicles")


def find_vehicle(session: SessionDep, user: User, vehicle_id: int) -> Vehicle | None:
    return session.scalar(
        select(Vehicle).where(Vehicle.id == vehicle_id, Vehicle.user_id == user.id)
    )


def get_or_404(session: SessionDep, user: User, vehicle_id: int) -> Vehicle:
    vehicle = find_vehicle(session, user, vehicle_id)
    if vehicle is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Veículo não encontrado")
    return vehicle


def check_vehicle(session: SessionDep, user: User, vehicle_id: int) -> None:
    """For the vehicle that a charge refers to."""
    if find_vehicle(session, user, vehicle_id) is None:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, "Veículo não encontrado")


def commit(session: SessionDep, conflict: str) -> None:
    try:
        session.commit()
    except IntegrityError as error:
        raise HTTPException(status.HTTP_409_CONFLICT, conflict) from error


REPEATED = "Já existe um veículo com esta matrícula"


@router.get("", response_model=list[VehicleOut])
def list_vehicles(session: SessionDep, user: CurrentUser):
    return session.scalars(
        select(Vehicle)
        .where(Vehicle.user_id == user.id)
        .order_by(Vehicle.brand, Vehicle.model, Vehicle.plate)
    ).all()


@router.post("", response_model=VehicleOut, status_code=status.HTTP_201_CREATED)
def create_vehicle(data: VehicleIn, session: SessionDep, user: CurrentUser):
    vehicle = Vehicle(user_id=user.id, **data.model_dump())
    session.add(vehicle)
    commit(session, REPEATED)
    return vehicle


@router.put("/{vehicle_id}", response_model=VehicleOut)
def update_vehicle(vehicle_id: int, data: VehicleIn, session: SessionDep, user: CurrentUser):
    vehicle = get_or_404(session, user, vehicle_id)
    for field, value in data.model_dump().items():
        setattr(vehicle, field, value)
    commit(session, REPEATED)
    return vehicle


@router.delete("/{vehicle_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_vehicle(vehicle_id: int, session: SessionDep, user: CurrentUser) -> None:
    session.delete(get_or_404(session, user, vehicle_id))
    commit(session, "O veículo tem carregamentos registados")
