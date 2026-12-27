import os

# The tests empty the tables, so they always use their own database.
os.environ["POSTGRES_DB"] = "evcharges_test"

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text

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


@pytest.fixture
def client():
    with engine.begin() as connection:
        connection.execute(text("TRUNCATE charges, ceme_budgets RESTART IDENTITY"))
    return TestClient(app)
