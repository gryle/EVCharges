import pytest
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db import engine
from app.models import Charge
from app.schemas import ChargeOut

HEADER = "data;kwh;custo;local;rede;cartao_ceme\n"
ROW = "2026-12-20;32,451;12,98;Lisboa;Mobi.e;Cartão A\n"


def send(client, text, *, dry_run=False, encoding="utf-8", vehicle_id: int | None = 1):
    content = text if isinstance(text, bytes) else text.encode(encoding)
    return client.post(
        "/api/charges/import",
        params={"dry_run": dry_run, **({"vehicle_id": vehicle_id} if vehicle_id else {})},
        content=content,
        headers={"Content-Type": "text/csv"},
    )


def charges():
    with Session(engine) as session:
        rows = session.scalars(select(Charge).order_by(Charge.id))
        return [ChargeOut.model_validate(row).model_dump(mode="json") for row in rows]


def test_import(client):
    response = send(client, HEADER + ROW + "19/12/2026;20;0;Porto;Tesla;\n;;;;;\n")
    assert response.status_code == 200
    assert response.json() == {"new": 2, "duplicates": 0, "errors": []}
    assert charges() == [
        {
            "id": 1,
            "vehicle_id": 1,
            "date": "2026-12-20",
            "kwh": "32.451",
            "cost": "12.98",
            "location": "Lisboa",
            "network": "Mobi.e",
            "ceme_card": "Cartão A",
            "comments": None,
            "cost_per_kwh": "0.4000",
        },
        {
            "id": 2,
            "vehicle_id": 1,
            "date": "2026-12-19",
            "kwh": "20.000",
            "cost": "0.00",
            "location": "Porto",
            "network": "Tesla",
            "ceme_card": None,
            "comments": None,
            "cost_per_kwh": "0.0000",
        },
    ]


def test_dry_run_saves_nothing(client):
    assert send(client, HEADER + ROW, dry_run=True).json()["new"] == 1
    assert charges() == []


@pytest.mark.parametrize(
    ("text", "encoding"),
    [
        (HEADER + ROW, "utf-8-sig"),
        (HEADER + ROW, "cp1252"),
        ((HEADER + ROW).replace("\n", "\r\n"), "utf-8"),
        ((HEADER + ROW).replace(";", "\t"), "utf-8"),
        (
            'data,kwh,custo,local,rede,ceme\n20-12-2026,"32,451",12.98,Lisboa,mobie,Cartão A\n',
            "utf-8",
        ),
        (
            "Rede;Cartão CEME;Data;Custo (€);kWh;Local\n"
            "MOBI.E;Cartão A;20/12/2026;12,98 €;32,451;Lisboa\n",
            "utf-8",
        ),
    ],
)
def test_accepted_variants(client, text, encoding):
    assert send(client, text, encoding=encoding).json()["errors"] == []
    [charge] = charges()
    del charge["id"]
    assert charge == {
        "vehicle_id": 1,
        "date": "2026-12-20",
        "kwh": "32.451",
        "cost": "12.98",
        "location": "Lisboa",
        "network": "Mobi.e",
        "ceme_card": "Cartão A",
        "comments": None,
        "cost_per_kwh": "0.4000",
    }


def test_ceme_column_is_optional(client):
    text = "data;kwh;custo;local;rede\n2026-12-20;32,451;12,98;Lisboa;Mobi.e\n"
    assert send(client, text).json()["new"] == 1
    assert charges()[0]["ceme_card"] is None


@pytest.mark.parametrize("name", ["comentarios", "Comentários", "comentário"])
def test_comments_column(client, name):
    text = HEADER.replace("\n", f";{name}\n") + ROW.replace("\n", ';"Lento; lugar 3"\n')
    assert send(client, text).json() == {"new": 1, "duplicates": 0, "errors": []}
    assert charges()[0]["comments"] == "Lento; lugar 3"


def test_commented_charge_is_not_imported_again(client):
    send(client, HEADER + ROW)
    [charge] = charges()
    client.put("/api/charges/1", json={**charge, "comments": "Posto lento"})

    assert send(client, HEADER + ROW).json() == {"new": 0, "duplicates": 1, "errors": []}
    assert [charge["comments"] for charge in charges()] == ["Posto lento"]


def test_importing_again_adds_only_what_is_new(client):
    # Two equal charges in the same file are two charges.
    send(client, HEADER + ROW + ROW)
    assert len(charges()) == 2

    response = send(client, HEADER + ROW + ROW + ROW.replace("20;", "21;", 1))
    assert response.json() == {"new": 1, "duplicates": 2, "errors": []}
    assert len(charges()) == 3


def test_one_bad_row_imports_nothing(client):
    text = HEADER + ROW + "31/02/2026;0;1,234;;Tesla;\n" + "2026-12-20;1;1;Porto;Tesla;Cartão A\n"
    response = send(client, text)
    assert response.status_code == 422
    first, second = response.json()["errors"]
    assert first["line"] == 3
    assert [problem["code"] for problem in first["problems"]] == ["date", "kwh", "cost", "location"]
    assert second == {"line": 4, "problems": [{"code": "ceme_card_network", "columns": ""}]}
    assert charges() == []


@pytest.mark.parametrize(
    ("text", "code", "columns"),
    [
        ("", "empty", ""),
        (HEADER, "only_header", ""),
        (ROW, "unknown_column", "2026-12-20"),
        ("data;kwh;custo;local\n", "missing_columns", "rede"),
        ("data;data;kwh;custo;local;rede\n", "repeated_column", "data"),
        (HEADER + '2026-12-20;1;1;"Lisboa;Tesla;\n', "quotes", ""),
        ("data,kwh,custo,local,rede\n2026-12-20,32,45,12.98,Lisboa,Tesla\n", "extra_columns", ""),
        (b"PK\x03\x04\x00\x00", "not_text", ""),
    ],
)
def test_unusable_file(client, text, code, columns):
    response = send(client, text, dry_run=True)
    assert response.status_code == 200
    [error] = response.json()["errors"]
    assert error["problems"] == [{"code": code, "columns": columns}]


def test_thousands_of_rows(client):
    rows = "".join(f"2026-12-20;{n},5;1;Lisboa;Tesla;\n" for n in range(1, 10_001))
    assert send(client, HEADER + rows).json()["new"] == 10_000
    assert send(client, HEADER + rows).json() == {"new": 0, "duplicates": 10_000, "errors": []}


PLATE_HEADER = HEADER.replace("\n", ";matricula\n")


def with_plate(plate):
    return ROW.replace("\n", f";{plate}\n")


def test_vehicle_comes_from_the_plate_or_else_from_the_request(client):
    client.post("/api/vehicles", json={"brand": "Kia", "model": "EV3", "plate": "CC-11-DD"})
    text = PLATE_HEADER + with_plate("cc 11 dd") + with_plate("")
    assert send(client, text, vehicle_id=1).json() == {"new": 2, "duplicates": 0, "errors": []}
    assert [charge["vehicle_id"] for charge in charges()] == [2, 1]


def test_row_without_a_known_vehicle_is_an_error(client, other):
    other.post("/api/vehicles", json={"brand": "Kia", "model": "EV3", "plate": "CC-11-DD"})
    text = PLATE_HEADER + with_plate("") + with_plate("CC-11-DD") + with_plate("AA-00-BB")
    errors = send(client, text, vehicle_id=None).json()["errors"]
    assert [error["line"] for error in errors] == [2, 3]
    assert errors[0]["problems"] == [{"code": "vehicle_id", "columns": ""}]
    assert send(client, HEADER + ROW, vehicle_id=2).status_code == 422
    assert charges() == []


def test_equal_charges_of_two_vehicles_are_not_duplicates(client):
    client.post("/api/vehicles", json={"brand": "Kia", "model": "EV3", "plate": "CC-11-DD"})
    first, second = with_plate("AA-00-BB"), with_plate("CC-11-DD")
    send(client, PLATE_HEADER + first)
    assert send(client, PLATE_HEADER + second).json()["new"] == 1
    assert send(client, PLATE_HEADER + second + first).json()["duplicates"] == 2
    # A file from before there were vehicles, whatever the vehicle chosen now.
    assert send(client, HEADER + ROW + ROW, vehicle_id=2).json()["duplicates"] == 2


def test_other_users_charges_are_not_duplicates(client, other):
    send(client, HEADER + ROW)
    assert send(other, HEADER + ROW, vehicle_id=2).json()["new"] == 1
