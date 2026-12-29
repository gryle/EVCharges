import csv
import io
from collections.abc import Iterable
from decimal import Decimal

from app.models import Charge

# Charge field -> header. The import must accept these headers and the values below.
HEADERS = {
    "date": "data",
    "kwh": "kwh",
    "cost": "custo",
    "location": "local",
    "network": "rede",
    "ceme_card": "cartao_ceme",
    "comments": "comentarios",
    "vehicle_id": "matricula",
}


def export_charges(charges: Iterable[Charge], plates: dict[int, str]) -> bytes:
    """A CSV that Excel in Portuguese opens directly and that the import reads back unchanged.

    `plates` has the plate of each vehicle id.
    """
    output = io.StringIO(newline="")
    writer = csv.writer(output, delimiter=";")
    writer.writerow(HEADERS.values())
    for charge in charges:
        values = {field: getattr(charge, field) for field in HEADERS}
        values["vehicle_id"] = plates.get(charge.vehicle_id)
        writer.writerow(format_value(value) for value in values.values())
    # Without the BOM, Excel does not recognise UTF-8.
    return output.getvalue().encode("utf-8-sig")


def format_value(value: object) -> object:
    return str(value).replace(".", ",") if isinstance(value, Decimal) else value
