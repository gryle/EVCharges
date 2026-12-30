import pytest

CHARGE = {
    "vehicle_id": 1,
    "date": "2026-12-20",
    "kwh": "32.451",
    "cost": "12.98",
    "location": "Lisboa",
    "network": "Mobi.e",
    "ceme_card": "Cartão A",
    "comments": None,
}
HEADER = "data;kwh;custo;local;rede;cartao_ceme;comentarios;matricula"


def add(client, **change):
    assert client.post("/api/charges", json={**CHARGE, **change}).status_code == 201


def export(client, **filters):
    response = client.get("/api/charges/export", params=filters)
    assert response.status_code == 200
    return response


def lines(response):
    return response.content.decode("utf-8-sig").splitlines()


def test_export_oldest_first(client):
    add(client)
    add(client, date="2026-12-01", network="Tesla", ceme_card=None, kwh="20", cost="0")

    response = export(client)
    assert response.headers["content-type"] == "text/csv; charset=utf-8"
    assert response.headers["content-disposition"] == 'attachment; filename="carregamentos.csv"'
    assert response.content.startswith(b"\xef\xbb\xbf")
    assert lines(response) == [
        HEADER,
        "2026-12-01;20,000;0,00;Lisboa;Tesla;;;AA-00-BB",
        "2026-12-20;32,451;12,98;Lisboa;Mobi.e;Cartão A;;AA-00-BB",
    ]


@pytest.mark.parametrize(
    ("filters", "match"),
    [
        ({"month": "2026-11"}, {"date": "2026-11-30"}),
        ({"location": "Porto"}, {"location": "Porto"}),
        ({"network": "Tesla"}, {"network": "Tesla", "ceme_card": None}),
        ({"ceme_card": "Cartão B"}, {"ceme_card": "Cartão B"}),
    ],
)
def test_export_follows_the_filters(client, filters, match):
    add(client, comments="excluded")
    add(client, comments="included", **match)

    [_, row] = lines(export(client, **filters))
    assert row.endswith(";included;AA-00-BB")


def test_invalid_month(client):
    assert client.get("/api/charges/export", params={"month": "2026-13"}).status_code == 422


def test_export_without_charges_has_only_the_header(client):
    assert lines(export(client)) == [HEADER]


def test_export_is_not_paginated(client):
    rows = "".join(f"2026-12-20;{n};1;Lisboa;Tesla;;;AA-00-BB\n" for n in range(1, 302))
    client.post("/api/charges/import", content=f"{HEADER}\n{rows}".encode())
    assert len(lines(export(client))) == 302


def test_exported_file_can_be_imported_back(client):
    add(client, comments='Posto "lento"; lugar 3\nPiso -1, à direita')
    add(client, comments="=1+1", location='"Casa"; garagem')
    client.post("/api/vehicles", json={"brand": "Kia", "model": "EV3", "plate": "CC-11-DD"})
    add(client, date="2026-12-01", network="Tesla", ceme_card=None, vehicle_id=2)
    before = client.get("/api/charges").json()
    content = export(client).content

    def send():
        return client.post("/api/charges/import", content=content).json()

    assert send() == {"new": 0, "duplicates": 3, "errors": []}
    for charge in before["items"]:
        client.delete(f"/api/charges/{charge['id']}")
    assert send() == {"new": 3, "duplicates": 0, "errors": []}

    def without_ids(page):
        return [{**charge, "id": None} for charge in page["items"]]

    assert without_ids(client.get("/api/charges").json()) == without_ids(before)
