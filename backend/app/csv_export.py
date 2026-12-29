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
}


def export_charges(charges: Iterable[Charge]) -> bytes:
    """A CSV that Excel in Portuguese opens directly and that the import reads back unchanged."""
    output = io.StringIO(newline="")
    writer = csv.writer(output, delimiter=";")
    writer.writerow(HEADERS.values())
    for charge in charges:
        writer.writerow(format_value(getattr(charge, field)) for field in HEADERS)
    # Without the BOM, Excel does not recognise UTF-8.
    return output.getvalue().encode("utf-8-sig")


def format_value(value: object) -> object:
    return str(value).replace(".", ",") if isinstance(value, Decimal) else value
