import csv
import datetime
import io
import unicodedata
from collections import Counter, defaultdict
from typing import NamedTuple

from pydantic import ValidationError
from sqlalchemy import insert, select
from sqlalchemy.orm import Session

from app.models import Charge, User, Vehicle
from app.schemas import ChargeIn, ImportReport, RowError, canonical_plate

# Normalised header -> charge field. The labels used in the app's form are accepted too.
COLUMNS = {
    "data": "date",
    "kwh": "kwh",
    "custo": "cost",
    "local": "location",
    "rede": "network",
    "cartaoceme": "ceme_card",
    "ceme": "ceme_card",
    "comentarios": "comments",
    "comentario": "comments",
    "matricula": "plate",
    "veiculo": "plate",
}
REQUIRED = {"date": "data", "kwh": "kwh", "cost": "custo", "location": "local", "network": "rede"}
DATE_FORMATS = ("%Y-%m-%d", "%d/%m/%Y", "%d-%m-%Y")
MESSAGES = {
    "vehicle_id": "matrícula em falta ou de um veículo que não está registado",
    "date": "data inválida (use AAAA-MM-DD ou DD/MM/AAAA)",
    "kwh": "kWh tem de ser um número maior que zero, com até 3 casas decimais",
    "cost": "custo tem de ser um número igual ou maior que zero, com até 2 casas decimais",
    "location": "local é obrigatório e tem no máximo 200 caracteres",
    "network": "rede é obrigatória e tem no máximo 100 caracteres",
    "ceme_card": "cartão CEME tem no máximo 100 caracteres",
    "comments": "comentários têm no máximo 1000 caracteres",
}


class InvalidFile(Exception):
    def __init__(self, line: int, message: str):
        super().__init__(message)
        self.error = RowError(line=line, message=message)


class Row(NamedTuple):
    charge: ChargeIn
    has_plate: bool  # otherwise the vehicle is the one chosen for the whole file


def import_charges(
    session: Session, user: User, content: bytes, *, vehicle_id: int | None, dry_run: bool
) -> ImportReport:
    """Import every row or none. Charges that are already registered are left out.

    `vehicle_id` is the vehicle of the rows without a plate.
    """
    query = select(Vehicle.plate, Vehicle.id).where(Vehicle.user_id == user.id)
    vehicles = {plate: vehicle for plate, vehicle in session.execute(query)}
    try:
        rows, errors = parse(content, vehicles, vehicle_id)
    except InvalidFile as invalid:
        rows, errors = [], [invalid.error]
    if errors:
        return ImportReport(new=0, duplicates=0, errors=errors)

    new = without_registered(session, user, rows)
    if new and not dry_run:
        session.execute(
            insert(Charge), [{"user_id": user.id, **charge.model_dump()} for charge in new]
        )
        session.commit()
    return ImportReport(new=len(new), duplicates=len(rows) - len(new), errors=[])


def parse(
    content: bytes, vehicles: dict[str, int], vehicle_id: int | None
) -> tuple[list[Row], list[RowError]]:
    text = decode(content)
    # strict, so that an unclosed quote is an error instead of swallowing the rows after it.
    reader = csv.reader(io.StringIO(text, newline=""), delimiter=delimiter(text), strict=True)
    fields: list[str | None] | None = None
    rows, errors = [], []
    try:
        for row in reader:
            if not any(cell.strip() for cell in row):
                continue
            if fields is None:
                fields = parse_header(row, reader.line_num)
                continue
            try:
                rows.append(parse_row(fields, row, vehicles, vehicle_id))
            except ValueError as error:
                errors.append(RowError(line=reader.line_num, message=describe(error)))
    except csv.Error as error:
        raise InvalidFile(reader.line_num, "aspas mal fechadas ou texto inválido") from error
    if fields is None:
        raise InvalidFile(1, "o ficheiro está vazio")
    if not rows and not errors:
        raise InvalidFile(1, "o ficheiro só tem o cabeçalho")
    return rows, errors


def decode(content: bytes) -> str:
    # NUL bytes mean a spreadsheet (.xlsx) or UTF-16, and PostgreSQL does not store them.
    if b"\0" not in content:
        # Excel in Portuguese saves "CSV" as Windows-1252 and "CSV UTF-8" with a BOM.
        for encoding in ("utf-8-sig", "cp1252"):
            try:
                return content.decode(encoding)
            except UnicodeDecodeError:
                continue
    raise InvalidFile(1, "o ficheiro não é um CSV de texto (guarde-o como CSV UTF-8)")


def delimiter(text: str) -> str:
    header = text.lstrip().partition("\n")[0]
    return max(";,\t", key=header.count)


def parse_header(row: list[str], line: int) -> list[str | None]:
    """The charge field of each column, or None for a column without a name."""
    fields: list[str | None] = []
    for name in row:
        field = COLUMNS.get(normalise(name))
        if field is None and name.strip():
            raise InvalidFile(line, f"coluna desconhecida: {name.strip()[:50]}")
        if field is not None and field in fields:
            raise InvalidFile(line, f"coluna repetida: {name.strip()}")
        fields.append(field)
    missing = [name for field, name in REQUIRED.items() if field not in fields]
    if missing:
        raise InvalidFile(line, f"faltam colunas no cabeçalho: {', '.join(missing)}")
    return fields


def normalise(name: str) -> str:
    """'Cartão CEME' and 'cartao_ceme' are the same column, and so are 'Custo (€)' and 'custo'."""
    decomposed = unicodedata.normalize("NFKD", name).lower()
    return "".join(char for char in decomposed if char.isascii() and char.isalnum())


def parse_row(
    fields: list[str | None], row: list[str], vehicles: dict[str, int], vehicle_id: int | None
) -> Row:
    # Typically an unquoted decimal comma in a comma-separated file, which shifts the values.
    if len(row) > len(fields):
        raise ValueError("a linha tem mais colunas do que o cabeçalho")
    values = {field: cell.strip() for field, cell in zip(fields, row, strict=False) if field}
    plate = canonical_plate(values.pop("plate", ""))
    charge = ChargeIn.model_validate(
        {
            **values,
            "vehicle_id": vehicles.get(plate) if plate else vehicle_id,
            "date": parse_date(values.get("date", "")),
            "kwh": parse_decimal(values.get("kwh", "")),
            "cost": parse_decimal(values.get("cost", "").removesuffix("€")),
        }
    )
    return Row(charge, bool(plate))


def parse_date(value: str) -> datetime.date | None:
    for date_format in DATE_FORMATS:
        try:
            return datetime.datetime.strptime(value, date_format).date()
        except ValueError:
            continue
    return None


def parse_decimal(value: str) -> str:
    return value.strip().replace(",", ".")


def describe(error: ValueError) -> str:
    if not isinstance(error, ValidationError):
        return str(error)
    return "; ".join(
        MESSAGES[str(detail["loc"][0])] if detail["loc"] else str(detail["ctx"]["error"])
        for detail in error.errors()
    )


def without_registered(session: Session, user: User, rows: list[Row]) -> list[ChargeIn]:
    """Counts equal charges, so two identical rows in a file are both kept the first time.

    Comments do not count: importing a file again must not duplicate a charge commented since.
    A vehicle missing on either side matches any other, since it may have been chosen later.
    """
    dates = [row.charge.date for row in rows]
    ignored = {"comments", "vehicle_id"}
    columns = [getattr(Charge, field) for field in ChargeIn.model_fields if field not in ignored]
    # Equal charges by vehicle.
    registered: dict[tuple, Counter[int | None]] = defaultdict(Counter)
    for vehicle_id, *key in session.execute(
        select(Charge.vehicle_id, *columns).where(
            Charge.user_id == user.id, Charge.date.between(min(dates), max(dates))
        )
    ):
        registered[tuple(key)][vehicle_id] += 1

    def is_registered(row: Row) -> bool:
        vehicles = registered[tuple(row.charge.model_dump(exclude=ignored).values())]
        candidates = [row.charge.vehicle_id, None, *([] if row.has_plate else list(vehicles))]
        for vehicle_id in candidates:
            if vehicles[vehicle_id]:
                vehicles[vehicle_id] -= 1
                return True
        return False

    # Rows with a plate go first, so that the others do not take their match.
    order = sorted(range(len(rows)), key=lambda index: not rows[index].has_plate)
    duplicates = {index for index in order if is_registered(rows[index])}
    return [row.charge for index, row in enumerate(rows) if index not in duplicates]
