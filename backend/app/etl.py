from datetime import date, datetime
from zoneinfo import ZoneInfo
from decimal import Decimal, InvalidOperation
from io import BytesIO
from zipfile import ZipFile, BadZipFile
from xml.etree.ElementTree import ParseError
from defusedxml.common import DefusedXmlException
import pandas as pd
from fastapi import HTTPException
from sqlalchemy import select
from .models import Project, Snapshot

REQUIRED = ["project_id", "date", "bac", "pv", "ev", "ac", "currency"]


def parse_file(data, filename):
    if len(data) > 5_000_000:
        raise HTTPException(413, "El archivo supera el límite de 5 MB.")
    try:
        if filename.lower().endswith(".csv"):
            frame = pd.read_csv(BytesIO(data), dtype=str, keep_default_na=False, nrows=10001)
        elif filename.lower().endswith(".xlsx"):
            with ZipFile(BytesIO(data)) as archive:
                if sum(i.file_size for i in archive.infolist()) > 25_000_000:
                    raise HTTPException(413, "El XLSX descomprimido supera 25 MB.")
            frame = pd.read_excel(
                BytesIO(data), dtype=str, keep_default_na=False, engine="openpyxl", nrows=10001
            )
        else:
            raise HTTPException(422, "Utiliza CSV UTF-8 o Excel XLSX.")
    except HTTPException:
        raise
    except (
        ValueError,
        UnicodeError,
        BadZipFile,
        KeyError,
        OSError,
        ParseError,
        DefusedXmlException,
    ) as exc:
        raise HTTPException(422, "No se puede leer el archivo. Comprueba su formato.") from exc
    if len(frame) > 10000:
        raise HTTPException(413, "Máximo 10.000 filas por importación.")
    return frame.fillna("").to_dict("records"), list(frame.columns)


def validate_rows(rows, mapping, db):
    projects = {p.id: p for p in db.scalars(select(Project)).all()}
    existing = {(s.project_id, s.date) for s in db.scalars(select(Snapshot)).all()}
    seen, valid, issues = set(), [], []
    for number, original in enumerate(rows, 2):
        row = {
            field: str(original.get(mapping.get(field, field), "")).strip() for field in REQUIRED
        }
        fields = []
        try:
            fields = [k for k in REQUIRED if not row[k]]
            if fields:
                raise ValueError("Faltan campos obligatorios.")
            fields = ["project_id"]
            if row["project_id"] not in projects:
                raise ValueError("El proyecto no existe.")
            fields = ["date"]
            when = date.fromisoformat(row["date"])
            if when.isoformat() != row["date"]:
                raise ValueError("Utiliza fechas ISO AAAA-MM-DD.")
            fields = ["currency"]
            if row["currency"] != projects[row["project_id"]].currency:
                raise ValueError("Moneda incompatible con el proyecto. No se convierte.")
            for field in ("bac", "pv", "ev", "ac"):
                fields = [field]
                value = Decimal(row[field])
                if (
                    not value.is_finite()
                    or value < 0
                    or value > Decimal("999999999999.99")
                    or value.as_tuple().exponent < -2
                ):
                    raise ValueError("Importe inválido: máximo dos decimales, no negativo.")
                row[field] = str(value)
            fields = ["pv", "ev", "bac"]
            if Decimal(row["pv"]) > Decimal(row["bac"]) or Decimal(row["ev"]) > Decimal(row["bac"]):
                raise ValueError("PV y EV no pueden superar BAC.")
            fields = ["project_id", "date"]
            key = row["project_id"], row["date"]
            if key in seen or key in existing:
                raise ValueError("Duplicado: proyecto y fecha ya presentes. No se sobrescribe.")
            seen.add(key)
            row["warnings"] = (
                ["Fecha futura: confirma que el registro corresponde a un escenario simulado."]
                if when > datetime.now(ZoneInfo("Europe/Madrid")).date()
                else []
            )
            valid.append(row)
        except (ValueError, InvalidOperation) as exc:
            issues.append(
                {
                    "row": number,
                    "kind": "Duplicado" if "Duplicado" in str(exc) else "Error",
                    "message": str(exc),
                    "data": original,
                    "normalized": row,
                    "fields": fields,
                }
            )
    return valid, issues
