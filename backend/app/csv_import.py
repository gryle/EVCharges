import csv
import datetime
import io
import unicodedata
from collections import Counter

from pydantic import ValidationError
from sqlalchemy import insert, select
from sqlalchemy.orm import Session

from app.models import Charge
from app.schemas import ChargeIn, ImportReport, RowError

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
}
REQUIRED = {"date": "data", "kwh": "kwh", "cost": "custo", "location": "local", "network": "rede"}
DATE_FORMATS = ("%Y-%m-%d", "%d/%m/%Y", "%d-%m-%Y")
MESSAGES = {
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


def import_charges(session: Session, content: bytes, *, dry_run: bool) -> ImportReport:
    """Import every row or none. Charges that are already registered are left out."""
    try:
        charges, errors = parse(content)
    except InvalidFile as invalid:
        charges, errors = [], [invalid.error]
    if errors:
        return ImportReport(new=0, duplicates=0, errors=errors)

    new = without_registered(session, charges)
    if new and not dry_run:
        session.execute(insert(Charge), [charge.model_dump() for charge in new])
        session.commit()
    return ImportReport(new=len(new), duplicates=len(charges) - len(new), errors=[])


def parse(content: bytes) -> tuple[list[ChargeIn], list[RowError]]:
    text = decode(content)
    # strict, so that an unclosed quote is an error instead of swallowing the rows after it.
    reader = csv.reader(io.StringIO(text, newline=""), delimiter=delimiter(text), strict=True)
    fields: list[str | None] | None = None
    charges, errors = [], []
    try:
        for row in reader:
            if not any(cell.strip() for cell in row):
                continue
            if fields is None:
                fields = parse_header(row, reader.line_num)
                continue
            try:
                charges.append(parse_row(fields, row))
            except ValueError as error:
                errors.append(RowError(line=reader.line_num, message=describe(error)))
    except csv.Error as error:
        raise InvalidFile(reader.line_num, "aspas mal fechadas ou texto inválido") from error
    if fields is None:
        raise InvalidFile(1, "o ficheiro está vazio")
    if not charges and not errors:
        raise InvalidFile(1, "o ficheiro só tem o cabeçalho")
    return charges, errors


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


def parse_row(fields: list[str | None], row: list[str]) -> ChargeIn:
    # Typically an unquoted decimal comma in a comma-separated file, which shifts the values.
    if len(row) > len(fields):
        raise ValueError("a linha tem mais colunas do que o cabeçalho")
    values = {field: cell.strip() for field, cell in zip(fields, row, strict=False) if field}
    return ChargeIn.model_validate(
        {
            **values,
            "date": parse_date(values.get("date", "")),
            "kwh": parse_decimal(values.get("kwh", "")),
            "cost": parse_decimal(values.get("cost", "").removesuffix("€")),
        }
    )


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


def without_registered(session: Session, charges: list[ChargeIn]) -> list[ChargeIn]:
    """Counts equal charges, so two identical rows in a file are both kept the first time.

    Comments do not count: importing a file again must not duplicate a charge commented since.
    """
    dates = [charge.date for charge in charges]
    columns = [getattr(Charge, field) for field in ChargeIn.model_fields if field != "comments"]
    registered = Counter(
        tuple(row)
        for row in session.execute(
            select(*columns).where(Charge.date.between(min(dates), max(dates)))
        )
    )
    new = []
    for charge in charges:
        key = tuple(charge.model_dump(exclude={"comments"}).values())
        if registered[key]:
            registered[key] -= 1
        else:
            new.append(charge)
    return new
