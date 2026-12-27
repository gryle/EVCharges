import pytest
from alembic import command

CHARGE = {
    "date": "2026-12-20",
    "kwh": "32.451",
    "cost": "12.98",
    "location": "Lisboa",
    "network": "Mobi.e",
    "ceme_card": "Cartão A",
}


def test_migrations_match_models(alembic_config):
    command.check(alembic_config)


def test_health(client):
    assert client.get("/api/health").json() == {"status": "ok"}


def test_create_and_list_newest_first(client):
    created = client.post("/api/charges", json=CHARGE)
    assert created.status_code == 201
    assert created.json() == {"id": 1, **CHARGE}
    client.post("/api/charges", json={**CHARGE, "date": "2026-12-25"})
    client.post("/api/charges", json={**CHARGE, "date": "2026-12-01"})

    dates = [charge["date"] for charge in client.get("/api/charges").json()]
    assert dates == ["2026-12-25", "2026-12-20", "2026-12-01"]


@pytest.mark.parametrize("spelling", ["mobi.e", "MOBI.E", " Mobie "])
def test_mobie_spellings_are_unified(client, spelling):
    response = client.post("/api/charges", json={**CHARGE, "network": spelling})
    assert response.json()["network"] == "Mobi.e"


def test_ceme_card_is_optional_on_mobie(client):
    response = client.post("/api/charges", json={**CHARGE, "ceme_card": " "})
    assert response.status_code == 201
    assert response.json()["ceme_card"] is None


@pytest.mark.parametrize(
    "change",
    [
        {"network": "Tesla"},  # with a CEME card
        {"kwh": "0"},
        {"cost": "-1"},
        {"cost": "1.234"},
        {"location": "  "},
        {"network": ""},
        {"date": "20-12-2026"},
    ],
)
def test_invalid_charge_is_rejected(client, change):
    assert client.post("/api/charges", json={**CHARGE, **change}).status_code == 422
    assert client.get("/api/charges").json() == []


def test_update(client):
    client.post("/api/charges", json=CHARGE)
    changed = {**CHARGE, "network": "Tesla", "ceme_card": None, "cost": "0.00"}
    assert client.put("/api/charges/1", json=changed).json() == {"id": 1, **changed}
    assert client.get("/api/charges").json() == [{"id": 1, **changed}]


def test_delete(client):
    client.post("/api/charges", json=CHARGE)
    assert client.delete("/api/charges/1").status_code == 204
    assert client.get("/api/charges").json() == []


def test_unknown_charge_is_404(client):
    assert client.put("/api/charges/99", json=CHARGE).status_code == 404
    assert client.delete("/api/charges/99").status_code == 404
