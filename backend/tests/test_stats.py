import pytest


def add_charge(client, date, cost, kwh="10", card="Cartão A", network="Mobi.e", location="Lisboa"):
    response = client.post(
        "/api/charges",
        json={
            "date": date,
            "kwh": kwh,
            "cost": cost,
            "location": location,
            "network": network,
            "ceme_card": card,
        },
    )
    assert response.status_code == 201


def add_budget(client, start_month, amount, card="Cartão A"):
    budget = {"ceme_card": card, "start_month": start_month, "monthly_amount": amount}
    assert client.post("/api/budgets", json=budget).status_code == 201


def get_stats(client, month, **filters):
    response = client.get("/api/stats", params={"month": month, **filters})
    assert response.status_code == 200
    return response.json()


def remaining(stats):
    """Remaining budget by month, without the months where no budget applies."""
    return {
        month["month"]: month["budget_remaining"]
        for month in stats["months"]
        if month["budget_remaining"] is not None
    }


def test_empty(client):
    stats = get_stats(client, "2026-02")
    assert len(stats["months"]) == 12
    assert stats["months"][0] == {
        "month": "2026-02",
        "kwh": "0.000",
        "cost": "0.00",
        "cost_per_kwh": None,
        "budget_remaining": None,
    }
    assert stats["months"][-1]["month"] == "2025-03"
    assert stats["all_time_cost_per_kwh"] is None
    assert stats["budgets"] == []


def test_averages_are_weighted_by_energy(client):
    add_charge(client, "2026-12-01", "10.00", kwh="10")
    add_charge(client, "2026-12-31", "5.00", kwh="40.5")
    add_charge(client, "2024-01-15", "30.00", kwh="50")  # outside the 12 months

    stats = get_stats(client, "2026-12")
    december = stats["months"][0]
    assert (december["kwh"], december["cost"]) == ("50.500", "15.00")
    assert december["cost_per_kwh"] == "0.2970"
    assert stats["all_time_cost_per_kwh"] == "0.4478"


@pytest.mark.parametrize(
    ("filters", "cost"),
    [
        ({}, "15.00"),
        ({"network": "Tesla"}, "8.00"),
        ({"ceme_card": "Cartão A"}, "1.00"),
        ({"location": "Braga"}, "12.00"),
        ({"location": "Braga", "network": "Mobi.e"}, "4.00"),
    ],
)
def test_filters(client, filters, cost):
    add_charge(client, "2026-12-01", "1.00")
    add_charge(client, "2026-12-02", "2.00", card=None)
    add_charge(client, "2026-12-03", "4.00", card="Cartão B", location="Braga")
    add_charge(client, "2026-12-04", "8.00", card=None, network="Tesla", location="Braga")
    assert get_stats(client, "2026-12", **filters)["months"][0]["cost"] == cost


def test_unspent_budget_carries_over(client):
    add_budget(client, "2026-10", "50.00")
    add_charge(client, "2026-09-30", "99.00")  # before the budget starts
    add_charge(client, "2026-10-31", "20.00")
    add_charge(client, "2026-12-01", "100.00")

    stats = get_stats(client, "2026-12")
    assert remaining(stats) == {"2026-10": "30.00", "2026-11": "80.00", "2026-12": "30.00"}
    assert stats["budgets"] == [
        {
            "ceme_card": "Cartão A",
            "monthly_amount": "50.00",
            "carried_over": "80.00",
            "spent": "100.00",
            "remaining": "30.00",
        }
    ]


def test_overspending_is_deducted_from_the_following_months(client):
    add_budget(client, "2026-10", "50.00")
    add_charge(client, "2026-10-10", "115.00")
    add_charge(client, "2026-12-10", "5.00")

    stats = get_stats(client, "2026-12")
    assert remaining(stats) == {"2026-10": "-65.00", "2026-11": "-15.00", "2026-12": "30.00"}
    assert stats["budgets"][0]["carried_over"] == "-15.00"


def test_changing_the_amount_keeps_past_months(client):
    add_budget(client, "2026-10", "50.00")
    add_budget(client, "2026-12", "10.00")
    assert remaining(get_stats(client, "2026-12")) == {
        "2026-10": "50.00",
        "2026-11": "100.00",
        "2026-12": "110.00",
    }


def test_carries_over_across_more_than_the_months_shown(client):
    add_budget(client, "2024-12", "10.00")
    assert remaining(get_stats(client, "2026-12"))["2026-12"] == "250.00"


def test_budgets_add_up_and_follow_the_card_and_network_filters(client):
    add_budget(client, "2026-12", "50.00")
    add_budget(client, "2026-12", "20.00", card="Cartão B")
    add_charge(client, "2026-12-05", "60.00")  # exceeds card A by 10
    add_charge(client, "2026-12-05", "5.00", card="Cartão B")

    def december(**filters):
        return get_stats(client, "2026-12", **filters)["months"][0]["budget_remaining"]

    assert december() == "5.00"
    assert december(network="Mobi.e") == "5.00"
    assert december(location="Braga") == "5.00"
    assert december(ceme_card="Cartão A") == "-10.00"
    assert december(ceme_card="Cartão C") is None
    assert december(network="Tesla") is None


@pytest.mark.parametrize("month", ["", "2026", "2026-13", "0001-01"])
def test_invalid_month_is_rejected(client, month):
    assert client.get("/api/stats", params={"month": month}).status_code == 422


def test_options_are_distinct_and_sorted(client):
    add_charge(client, "2026-12-01", "1", location="Porto")
    add_charge(client, "2026-12-01", "1", location="Braga")
    add_charge(client, "2026-12-01", "1", location="Braga", card=None, network="Tesla")
    assert client.get("/api/charges/options").json() == {
        "locations": ["Braga", "Porto"],
        "networks": ["Mobi.e", "Tesla"],
        "ceme_cards": ["Cartão A"],
    }
