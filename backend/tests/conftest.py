import os

# The tests empty the tables, so they always use their own database.
os.environ["POSTGRES_DB"] = "evcharges_test"

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text

from app import auth
from app.config import settings
from app.db import engine
from app.main import app


@pytest.fixture(scope="session")
def alembic_config() -> Config:
    return Config("alembic.ini")


@pytest.fixture(scope="session", autouse=True)
def database(alembic_config):
    admin = create_engine(
        settings.database_url.set(database="postgres"), isolation_level="AUTOCOMMIT"
    )
    with admin.connect() as connection:
        connection.execute(text("DROP DATABASE IF EXISTS evcharges_test"))
        connection.execute(text("CREATE DATABASE evcharges_test"))
    admin.dispose()
    command.upgrade(alembic_config, "head")
    yield
    engine.dispose()


# Nearly every test registers a user, and the real cost would double the time they take.
auth.SCRYPT_COST = 2**4

CREDENTIALS = {"username": "nuno", "password": "uma password"}
VEHICLE = {"brand": "Renault", "model": "Zoe", "plate": "AA-00-BB"}


@pytest.fixture
def anonymous():
    """Without users or data."""
    with engine.begin() as connection:
        connection.execute(text("TRUNCATE users, charges, ceme_budgets RESTART IDENTITY CASCADE"))
    return TestClient(app)


@pytest.fixture
def client(anonymous):
    """Logged in as the first user, who has the vehicle 1."""
    assert anonymous.post("/api/auth/register", json=CREDENTIALS).status_code == 201
    assert anonymous.post("/api/vehicles", json=VEHICLE).status_code == 201
    return anonymous


@pytest.fixture
def other(client):
    """Logged in as a second user, who has the vehicle 2."""
    other = TestClient(app)
    credentials = {**CREDENTIALS, "username": "maria"}
    assert other.post("/api/auth/register", json=credentials).status_code == 201
    assert other.post("/api/vehicles", json=VEHICLE).status_code == 201
    return other
