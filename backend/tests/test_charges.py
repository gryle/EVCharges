import pytest
from alembic import command

CHARGE = {
    "vehicle_id": 1,
    "date": "2026-12-20",
    "kwh": "32.451",
    "cost": "12.98",
    "location": "Lisboa",
    "network": "Mobi.e",
    "ceme_card": "Cartão A",
    "comments": "Posto lento\nLugar 3",
}


def test_migrations_match_models(alembic_config):
    command.check(alembic_config)


def test_health(client):
    assert client.get("/api/health").json() == {"status": "ok"}


def test_create_and_list_newest_first(client):
    created = client.post("/api/charges", json=CHARGE)
    assert created.status_code == 201
    assert created.json() == {"id": 1, **CHARGE, "cost_per_kwh": "0.4000"}
    client.post("/api/charges", json={**CHARGE, "date": "2026-12-25"})
    client.post("/api/charges", json={**CHARGE, "date": "2026-12-01"})

    dates = [charge["date"] for charge in client.get("/api/charges").json()["items"]]
    assert dates == ["2026-12-25", "2026-12-20", "2026-12-01"]


@pytest.mark.parametrize("spelling", ["mobi.e", "MOBI.E", " Mobie "])
def test_mobie_spellings_are_unified(client, spelling):
    response = client.post("/api/charges", json={**CHARGE, "network": spelling})
    assert response.json()["network"] == "Mobi.e"


def test_ceme_card_is_optional_on_mobie(client):
    response = client.post("/api/charges", json={**CHARGE, "ceme_card": " "})
    assert response.status_code == 201
    assert response.json()["ceme_card"] is None


def test_comments_are_optional(client):
    without = {name: value for name, value in CHARGE.items() if name != "comments"}
    for charge in (without, {**CHARGE, "comments": " \n "}):
        response = client.post("/api/charges", json=charge)
        assert response.status_code == 201
        assert response.json()["comments"] is None


@pytest.mark.parametrize(
    "change",
    [
        {"network": "Tesla"},  # with a CEME card
        {"kwh": "0"},
        {"cost": "-1"},
        {"cost": "1.234"},
        {"location": "  "},
        {"network": ""},
        {"comments": "x" * 1001},
        {"date": "20-12-2026"},
        {"vehicle_id": None},
        {"vehicle_id": 99},
    ],
)
def test_invalid_charge_is_rejected(client, change):
    assert client.post("/api/charges", json={**CHARGE, **change}).status_code == 422
    assert client.get("/api/charges").json() == {"items": [], "total": 0}


def test_update(client):
    client.post("/api/charges", json=CHARGE)
    changed = {**CHARGE, "network": "Tesla", "ceme_card": None, "cost": "0.00", "comments": None}
    expected = {"id": 1, **changed, "cost_per_kwh": "0.0000"}
    assert client.put("/api/charges/1", json=changed).json() == expected
    assert client.get("/api/charges").json()["items"] == [expected]


def test_delete(client):
    client.post("/api/charges", json=CHARGE)
    assert client.delete("/api/charges/1").status_code == 204
    assert client.get("/api/charges").json() == {"items": [], "total": 0}


def test_unknown_charge_is_404(client):
    assert client.put("/api/charges/99", json=CHARGE).status_code == 404
    assert client.delete("/api/charges/99").status_code == 404


def add(client, **change):
    assert client.post("/api/charges", json={**CHARGE, **change}).status_code == 201


def listed_ids(client, **params):
    body = client.get("/api/charges", params=params).json()
    return [charge["id"] for charge in body["items"]], body["total"]


def test_pages_cover_every_charge_once(client):
    for _ in range(5):  # all on the same date, so the id has to break the tie
        add(client)
    assert listed_ids(client, limit=2) == ([5, 4], 5)
    assert listed_ids(client, limit=2, offset=2) == ([3, 2], 5)
    assert listed_ids(client, limit=2, offset=4) == ([1], 5)
    assert listed_ids(client, limit=2, offset=6) == ([], 5)


def test_page_has_50_charges_by_default(client):
    for _ in range(51):
        add(client)
    ids, total = listed_ids(client)
    assert (len(ids), total) == (50, 51)


def test_filters(client):
    add(client, date="2026-11-30")
    add(client, date="2026-12-01", location="Porto")
    add(client, date="2026-12-31", network="Tesla", ceme_card=None)
    add(client, date="2027-01-01", ceme_card="Cartão B")

    assert listed_ids(client, month="2026-12") == ([3, 2], 2)
    assert listed_ids(client, location="Porto") == ([2], 1)
    assert listed_ids(client, network="Tesla") == ([3], 1)
    assert listed_ids(client, ceme_card="Cartão B") == ([4], 1)
    assert listed_ids(client, month="2026-12", network="Mobi.e") == ([2], 1)


@pytest.mark.parametrize(
    "params", [{"limit": 0}, {"limit": 201}, {"offset": -1}, {"month": "2026-13"}]
)
def test_invalid_query_is_rejected(client, params):
    assert client.get("/api/charges", params=params).status_code == 422


def test_options(client):
    add(client, date="2026-11-30")
    add(client, date="2026-12-01", location="Porto")
    add(client, date="2026-12-31", network="Tesla", ceme_card=None)
    assert client.get("/api/charges/options").json() == {
        "months": ["2026-12", "2026-11"],
        "locations": ["Lisboa", "Porto"],
        "networks": ["Mobi.e", "Tesla"],
        "ceme_cards": ["Cartão A"],
        "without_vehicle": 0,
    }
