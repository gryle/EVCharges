import pytest
from conftest import VEHICLE

CHARGE = {
    "vehicle_id": 1,
    "date": "2026-12-20",
    "kwh": "10",
    "cost": "4",
    "location": "Lisboa",
    "network": "Tesla",
}


def test_create_list_update_and_delete(client):
    created = client.post("/api/vehicles", json={"brand": "Kia", "model": "EV3", "plate": "x"})
    assert created.status_code == 201
    assert created.json() == {"id": 2, "brand": "Kia", "model": "EV3", "plate": "X"}

    changed = {"brand": "Kia", "model": "EV6", "plate": "CC-11-DD"}
    assert client.put("/api/vehicles/2", json=changed).json() == {"id": 2, **changed}
    assert client.get("/api/vehicles").json() == [{"id": 2, **changed}, {"id": 1, **VEHICLE}]

    assert client.delete("/api/vehicles/2").status_code == 204
    assert client.get("/api/vehicles").json() == [{"id": 1, **VEHICLE}]


@pytest.mark.parametrize(
    ("typed", "stored"),
    [
        ("aa00bc", "AA-00-BC"),
        (" 00 aa 01 ", "00-AA-01"),
        ("aa-01-02", "AA-01-02"),
        ("1234  bcd", "1234 BCD"),  # Spanish
        ("ab-123-cd", "AB-123-CD"),  # French
    ],
)
def test_plates_are_unified(client, typed, stored):
    response = client.post("/api/vehicles", json={**VEHICLE, "plate": typed})
    assert response.json()["plate"] == stored


def test_plate_is_unique_for_each_user(client, other):
    repeated = {**VEHICLE, "plate": "aa00bb"}
    assert client.post("/api/vehicles", json=repeated).status_code == 409
    second = client.post("/api/vehicles", json={**VEHICLE, "plate": "CC-11-DD"}).json()
    assert client.put(f"/api/vehicles/{second['id']}", json=repeated).status_code == 409


@pytest.mark.parametrize("change", [{"brand": " "}, {"model": ""}, {"plate": " "}])
def test_invalid_vehicle_is_rejected(client, change):
    assert client.post("/api/vehicles", json={**VEHICLE, **change}).status_code == 422


def test_vehicle_with_charges_cannot_be_deleted(client):
    assert client.post("/api/charges", json=CHARGE).status_code == 201
    assert client.delete("/api/vehicles/1").status_code == 409
    client.delete("/api/charges/1")
    assert client.delete("/api/vehicles/1").status_code == 204


def test_unknown_vehicle_is_404(client):
    assert client.put("/api/vehicles/99", json=VEHICLE).status_code == 404
    assert client.delete("/api/vehicles/99").status_code == 404
