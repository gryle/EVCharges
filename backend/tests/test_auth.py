import datetime

import pytest
from alembic import command
from conftest import CREDENTIALS, VEHICLE
from fastapi.testclient import TestClient
from sqlalchemy import text, update
from sqlalchemy.orm import Session

from app.auth import COOKIE, now
from app.config import settings
from app.db import engine
from app.main import app
from app.models import UserSession

CHARGE = {
    "vehicle_id": 1,
    "date": "2026-12-20",
    "kwh": "10.000",
    "cost": "4.00",
    "location": "Lisboa",
    "network": "Mobi.e",
    "ceme_card": "Cartão A",
}
BUDGET = {"ceme_card": "Cartão A", "start_month": "2026-12", "monthly_amount": "50.00"}


def status(client):
    return client.get("/api/auth/status").json()


def test_first_user_has_to_register(anonymous):
    assert status(anonymous) == {"user": None, "setup_required": True, "registration_open": True}

    response = anonymous.post("/api/auth/register", json=CREDENTIALS)
    assert response.status_code == 201
    assert response.json() == {"id": 1, "username": "nuno", "language": None}
    assert status(anonymous) == {
        "user": {"id": 1, "username": "nuno", "language": None},
        "setup_required": False,
        "registration_open": True,
    }


def test_registration_can_be_turned_off_except_for_the_first_user(anonymous, monkeypatch):
    monkeypatch.setattr(settings, "registration_enabled", False)
    assert status(anonymous)["registration_open"] is True
    assert anonymous.post("/api/auth/register", json=CREDENTIALS).status_code == 201

    assert status(anonymous)["registration_open"] is False
    second = {**CREDENTIALS, "username": "maria"}
    assert anonymous.post("/api/auth/register", json=second).status_code == 403
    assert anonymous.post("/api/auth/login", json=second).status_code == 401


def test_username_is_unique_whatever_the_case(client):
    repeated = {**CREDENTIALS, "username": " NUNO "}
    assert client.post("/api/auth/register", json=repeated).status_code == 409


@pytest.mark.parametrize(
    "change", [{"username": "ab"}, {"username": "a b c"}, {"password": "1234567"}]
)
def test_invalid_credentials_cannot_register(anonymous, change):
    response = anonymous.post("/api/auth/register", json={**CREDENTIALS, **change})
    assert response.status_code == 422


def test_login_and_logout(client):
    token = client.cookies[COOKIE]
    assert client.post("/api/auth/logout").status_code == 204
    assert COOKIE not in client.cookies
    # The session itself ends, not only the cookie.
    reused = TestClient(app, cookies={COOKIE: token})
    assert reused.get("/api/charges").status_code == 401

    wrong = {**CREDENTIALS, "password": "outra password"}
    assert client.post("/api/auth/login", json=wrong).status_code == 401
    unknown = {**CREDENTIALS, "username": "maria"}
    assert client.post("/api/auth/login", json=unknown).status_code == 401
    assert client.get("/api/charges").status_code == 401

    again = {**CREDENTIALS, "username": "Nuno"}
    assert client.post("/api/auth/login", json=again).status_code == 200
    assert client.get("/api/charges").status_code == 200


def change_password(client, current, new):
    data = {"current_password": current, "new_password": new}
    return client.post("/api/auth/password", json=data).status_code


def test_change_password_ends_the_other_sessions(client, other):
    elsewhere = TestClient(app)
    assert elsewhere.post("/api/auth/login", json=CREDENTIALS).status_code == 200
    old_token = client.cookies[COOKIE]

    assert change_password(client, CREDENTIALS["password"], "password nova") == 204
    assert client.get("/api/charges").status_code == 200
    assert elsewhere.get("/api/charges").status_code == 401
    assert TestClient(app, cookies={COOKIE: old_token}).get("/api/charges").status_code == 401
    # Another user keeps the session and the password.
    assert other.get("/api/charges").status_code == 200
    maria = {**CREDENTIALS, "username": "maria"}
    assert other.post("/api/auth/login", json=maria).status_code == 200

    assert elsewhere.post("/api/auth/login", json=CREDENTIALS).status_code == 401
    changed = {**CREDENTIALS, "password": "password nova"}
    assert elsewhere.post("/api/auth/login", json=changed).status_code == 200


def test_change_password_needs_the_current_one_and_a_valid_new_one(client):
    elsewhere = TestClient(app)
    assert change_password(elsewhere, CREDENTIALS["password"], "password nova") == 401
    elsewhere.post("/api/auth/login", json=CREDENTIALS)

    assert change_password(client, "errada", "password nova") == 403
    assert change_password(client, CREDENTIALS["password"], "1234567") == 422
    assert elsewhere.get("/api/charges").status_code == 200
    assert client.post("/api/auth/login", json=CREDENTIALS).status_code == 200


def test_language_belongs_to_the_user(client, other):
    assert client.put("/api/auth/language", json={"language": "de"}).status_code == 204
    assert client.put("/api/auth/language", json={"language": "it"}).status_code == 422
    assert status(client)["user"]["language"] == "de"
    assert status(other)["user"]["language"] is None

    elsewhere = TestClient(app)
    assert elsewhere.put("/api/auth/language", json={"language": "de"}).status_code == 401
    assert elsewhere.post("/api/auth/login", json=CREDENTIALS).json()["language"] == "de"


def test_session_expires(client):
    with Session(engine) as session:
        session.execute(update(UserSession).values(expires_at=now() - datetime.timedelta(1)))
        session.commit()
    assert client.get("/api/charges").status_code == 401


def test_cookie_is_protected(client):
    plain = client.post("/api/auth/login", json=CREDENTIALS).headers["set-cookie"].lower()
    assert "httponly" in plain and "samesite=strict" in plain
    assert "secure" not in plain
    proxied = client.post(
        "/api/auth/login", json=CREDENTIALS, headers={"X-Forwarded-Proto": "https"}
    )
    assert "secure" in proxied.headers["set-cookie"].lower()


def test_password_and_token_are_not_stored(client):
    with engine.connect() as connection:
        stored = connection.execute(
            text("SELECT password_hash, token_hash FROM users, user_sessions")
        ).one()
    assert CREDENTIALS["password"] not in stored.password_hash
    assert client.cookies[COOKIE] != stored.token_hash


def test_every_other_endpoint_needs_a_user(anonymous):
    checked = 0
    for path, methods in app.openapi()["paths"].items():
        if path.startswith("/api/auth/") or path == "/api/health":
            continue
        for method in methods:
            url = path.format(charge_id=1, budget_id=1, vehicle_id=1)
            assert anonymous.request(method, url).status_code == 401, (method, path)
            checked += 1
    assert checked >= 17


def test_users_only_see_and_change_their_own_data(client, other):
    client.post("/api/charges", json=CHARGE)
    client.post("/api/budgets", json=BUDGET)

    assert other.get("/api/charges").json() == {"items": [], "total": 0}
    assert other.get("/api/charges/options").json() == {
        "months": [],
        "locations": [],
        "networks": [],
        "ceme_cards": [],
        "without_vehicle": 0,
    }
    assert len(other.get("/api/charges/export").text.splitlines()) == 1
    assert other.get("/api/budgets").json() == []
    assert [vehicle["id"] for vehicle in other.get("/api/vehicles").json()] == [2]
    stats = other.get("/api/stats", params={"month": "2026-12"}).json()
    assert (stats["cost"], stats["budgets"]) == ("0.00", [])

    own = {**CHARGE, "vehicle_id": 2}
    assert other.put("/api/charges/1", json=own).status_code == 404
    assert other.delete("/api/charges/1").status_code == 404
    assert other.put("/api/budgets/1", json=BUDGET).status_code == 404
    assert other.delete("/api/budgets/1").status_code == 404
    assert other.put("/api/vehicles/1", json=VEHICLE).status_code == 404
    assert other.delete("/api/vehicles/1").status_code == 404
    # Another user's vehicle.
    assert other.post("/api/charges", json=CHARGE).status_code == 422
    assert other.post("/api/charges/assign-vehicle", json={"vehicle_id": 1}).status_code == 422
    assert client.get("/api/charges").json()["total"] == 1


def test_balances_do_not_mix_users_with_the_same_card(client, other):
    for user, vehicle_id, cost in ((client, 1, "4.00"), (other, 2, "7.00")):
        assert user.post("/api/budgets", json=BUDGET).status_code == 201
        user.post("/api/charges", json={**CHARGE, "vehicle_id": vehicle_id, "cost": cost})

    def remaining(user):
        return user.get("/api/stats", params={"month": "2026-12"}).json()["budget_remaining"]

    assert (remaining(client), remaining(other)) == ("46.00", "43.00")


def test_first_user_gets_the_data_from_before_there_were_users(anonymous, alembic_config):
    engine.dispose()
    command.downgrade(alembic_config, "0003")
    try:
        with engine.begin() as connection:
            connection.execute(
                text(
                    "INSERT INTO charges (date, kwh, cost, location, network, ceme_card) VALUES"
                    " ('2026-12-20', 10, 4, 'Lisboa', 'Mobi.e', 'Cartão A'),"
                    " ('2026-12-21', 20, 8, 'Porto', 'Tesla', NULL)"
                )
            )
            connection.execute(
                text(
                    "INSERT INTO ceme_budgets (ceme_card, start_month, monthly_amount)"
                    " VALUES ('Cartão A', '2026-12-01', 50)"
                )
            )
    finally:
        command.upgrade(alembic_config, "head")

    anonymous.post("/api/auth/register", json=CREDENTIALS)
    second = TestClient(app)
    second.post("/api/auth/register", json={**CREDENTIALS, "username": "maria"})
    assert second.get("/api/charges").json()["total"] == 0
    assert second.get("/api/budgets").json() == []

    charges = anonymous.get("/api/charges").json()
    assert [charge["vehicle_id"] for charge in charges["items"]] == [None, None]
    stats = anonymous.get("/api/stats", params={"month": "2026-12"}).json()
    assert (stats["cost"], stats["budget_remaining"]) == ("12.00", "46.00")

    # The old charges get a vehicle later, all at once.
    anonymous.post("/api/vehicles", json=VEHICLE)
    assert anonymous.get("/api/charges/options").json()["without_vehicle"] == 2
    exported = anonymous.get("/api/charges/export").content
    response = anonymous.post("/api/charges/assign-vehicle", json={"vehicle_id": 1})
    assert response.status_code == 204
    assert anonymous.get("/api/charges/options").json()["without_vehicle"] == 0
    # A file exported before that is still recognised.
    report = anonymous.post("/api/charges/import?vehicle_id=1", content=exported).json()
    assert report == {"new": 0, "duplicates": 2, "errors": []}
