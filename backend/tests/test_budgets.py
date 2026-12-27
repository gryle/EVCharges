import pytest

BUDGET = {"ceme_card": "Cartão A", "start_month": "2026-10", "monthly_amount": "50.00"}


def test_create_list_update_and_delete(client):
    created = client.post("/api/budgets", json=BUDGET)
    assert created.status_code == 201
    assert created.json() == {"id": 1, **BUDGET}

    changed = {**BUDGET, "monthly_amount": "60.00"}
    assert client.put("/api/budgets/1", json=changed).json() == {"id": 1, **changed}
    assert client.get("/api/budgets").json() == [{"id": 1, **changed}]

    assert client.delete("/api/budgets/1").status_code == 204
    assert client.get("/api/budgets").json() == []


def test_one_budget_per_card_and_month(client):
    client.post("/api/budgets", json=BUDGET)
    client.post("/api/budgets", json={**BUDGET, "start_month": "2026-11"})
    assert client.post("/api/budgets", json=BUDGET).status_code == 409
    assert client.put("/api/budgets/2", json=BUDGET).status_code == 409
    assert len(client.get("/api/budgets").json()) == 2


@pytest.mark.parametrize(
    "change",
    [
        {"ceme_card": " "},
        {"monthly_amount": "-1"},
        {"monthly_amount": "1.234"},
        {"start_month": "2026-13"},
        {"start_month": "2026-10-15"},
        {"start_month": "1026-10"},
    ],
)
def test_invalid_budget_is_rejected(client, change):
    assert client.post("/api/budgets", json={**BUDGET, **change}).status_code == 422


def test_unknown_budget_is_404(client):
    assert client.put("/api/budgets/99", json=BUDGET).status_code == 404
    assert client.delete("/api/budgets/99").status_code == 404
