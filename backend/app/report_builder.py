"""One typed dataset drives preview and all report formats."""

from io import BytesIO, StringIO
from xml.sax.saxutils import escape
import csv
from datetime import datetime
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment
from openpyxl.worksheet.table import Table, TableStyleInfo
from openpyxl.formatting.rule import CellIsRule
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table as PDFTable, TableStyle
from .reports import safe, pdf_report, xlsx_report
from .formatting import number_label

LABELS = {
    "id": "ID",
    "name": "Proyecto",
    "department": "Departamento",
    "bac": "Presupuesto aprobado",
    "pv": "PV",
    "ev": "EV",
    "ac": "Coste real",
    "cv": "CV",
    "sv": "SV",
    "cpi": "CPI",
    "spi": "SPI",
    "otd": "OTD",
    "eac": "EAC",
    "etc": "ETC",
    "vac": "VAC",
    "tcpi": "TCPI",
    "completed": "Completadas",
    "ontime": "Puntuales",
    "throughput": "Entregas completadas",
    "lead_time": "Tiempo total (días)",
    "cycle_time": "Tiempo de ciclo (días)",
    "milestones": "Hitos evaluados",
    "milestone_rate": "Hitos en plazo",
    "overdue": "Vencidas al corte",
    "planned_pct": "Planificado",
    "actual_pct": "Real",
    "progress_variance": "Desviación (p. p.)",
    "operational_status": "Estado operativo",
    "health": "Salud",
    "entity": "Registro",
    "key": "Identificador",
    "project": "Proyecto",
    "fields": "Campos",
    "message": "Incidencia",
}
TYPES = {
    "executive": (
        "Ejecutivo",
        ["id", "name", "department", "bac", "ac", "cpi", "spi", "cv", "otd"],
    ),
    "financial": (
        "Financiero",
        [
            "id",
            "name",
            "bac",
            "pv",
            "ev",
            "ac",
            "cv",
            "sv",
            "cpi",
            "spi",
            "eac",
            "etc",
            "vac",
            "tcpi",
        ],
    ),
    "operational": (
        "Operativo",
        [
            "id",
            "name",
            "completed",
            "ontime",
            "otd",
            "throughput",
            "lead_time",
            "cycle_time",
            "milestones",
            "milestone_rate",
            "overdue",
        ],
    ),
    "projects": (
        "Rendimiento por proyecto",
        [
            "id",
            "name",
            "department",
            "operational_status",
            "health",
            "planned_pct",
            "actual_pct",
            "progress_variance",
            "cpi",
            "spi",
        ],
    ),
    "indicators": ("Indicadores", ["id", "name", "cpi", "spi", "otd"]),
    "quality": ("Calidad de datos", ["entity", "key", "project", "fields", "message"]),
}
MONEY = {"bac", "pv", "ev", "ac", "cv", "sv", "eac", "etc", "vac"}
PERCENT = {"otd", "milestone_rate", "planned_pct", "actual_pct"}


def report_dataset(data, report_type="executive", indicators=""):
    title, keys = TYPES[report_type]
    if report_type == "indicators" and indicators:
        requested = list(dict.fromkeys(indicators.split(",")))
        if any(
            k not in LABELS
            or k
            in {
                "id",
                "name",
                "entity",
                "key",
                "project",
                "fields",
                "message",
                "department",
                "health",
                "operational_status",
            }
            for k in requested
        ):
            raise ValueError("Indicadores no disponibles.")
        keys = ["id", "name"] + requested
    if report_type == "quality":
        rows = [
            {**i, "fields": ", ".join(i["fields"])} for i in data["quality"]["available"]["issues"]
        ]
        rows.extend(
            dict(
                entity="Importación",
                key=f"{i['filename']}:{i['row']}",
                project=i.get("normalized", i.get("data", {})).get("project_id", ""),
                fields=", ".join(i.get("fields", [])),
                message=i["message"],
            )
            for i in data["quality"]["issues"]
        )
    else:
        rows = data["projects"]
    return dict(
        type=report_type,
        title=title,
        columns=[
            dict(
                key=k,
                label=LABELS[k],
                kind="money"
                if k in MONEY
                else "percent"
                if k in PERCENT
                else "number"
                if k
                not in {
                    "id",
                    "name",
                    "department",
                    "health",
                    "operational_status",
                    "entity",
                    "key",
                    "project",
                    "fields",
                    "message",
                }
                else "text",
            )
            for k in keys
        ],
        rows=[{k: r.get(k) for k in keys} for r in rows],
        summary=data["summary"],
        quality=data["quality"],
        reference=data["reference"],
        current_date=data["current_date"],
        simulation=data["simulation"],
        filters=data["filters"],
        currency=data["currency"],
    )


def render_report(data, dataset, format):
    if dataset["type"] == "executive" and format == "pdf":
        return pdf_report(data)
    if dataset["type"] == "executive" and format == "xlsx":
        return xlsx_report(data)
    columns = dataset["columns"]
    rows = dataset["rows"]
    if format == "csv":
        output = StringIO()
        writer = csv.writer(output, lineterminator="\n")
        writer.writerow([c["label"] for c in columns])
        writer.writerows([[safe(r[c["key"]]) for c in columns] for r in rows])
        return output.getvalue().encode("utf-8-sig")
    if format == "xlsx":
        book = Workbook()
        summary = book.active
        summary.title = "Resumen"
        summary.append(["Delivery Intelligence", dataset["title"]])
        summary.append(
            [
                "Fecha de corte",
                datetime.fromisoformat(data["reference"]) if data["reference"] else None,
            ]
        )
        summary["B2"].number_format = "dd/mm/yyyy"
        summary.append(["Periodo", data["filters"]["start"] + " / " + data["filters"]["end"]])
        summary.append(["Moneda", data["currency"]])
        summary.append(
            [
                "Procedencia",
                "Escenario sintético e importaciones identificadas"
                if data["simulation"]
                else "Registros importados",
            ]
        )
        summary.append(
            [
                "Calidad analítica",
                data["quality"]["available"]["rate"] / 100
                if data["quality"]["available"]["rate"] is not None
                else None,
            ]
        )
        summary["B6"].number_format = "0.0%"
        sheet = book.create_sheet("Detalle")
        sheet.append([c["label"] for c in columns])
        for row in rows:
            sheet.append(
                [
                    safe(
                        row[c["key"]] / 100
                        if c["kind"] == "percent" and row[c["key"]] is not None
                        else row[c["key"]]
                    )
                    for c in columns
                ]
            )
        for ws in book:
            ws.sheet_view.showGridLines = False
            ws.freeze_panes = "C2" if ws == sheet else None
            for cells in ws:
                for cell in cells:
                    cell.font = Font(name="Arial", size=10, color="0F2A44")
                    cell.alignment = Alignment(
                        vertical="center",
                        horizontal="right" if isinstance(cell.value, (int, float)) else "left",
                    )
            for cell in ws[1]:
                cell.fill = PatternFill("solid", fgColor="0F2A44")
                cell.font = Font(name="Arial", size=10, bold=True, color="FFFFFF")
            for col in ws.columns:
                ws.column_dimensions[col[0].column_letter].width = min(
                    65, max(16, max(len(str(c.value or "")) for c in col) + 3)
                )
        for i, col in enumerate(columns, 1):
            for cell in list(sheet.columns)[i - 1][1:]:
                cell.number_format = (
                    "0.0%"
                    if col["kind"] == "percent"
                    else f'#,##0.00 "{data["currency"]}";[Red]-#,##0.00 "{data["currency"]}"'
                    if col["kind"] == "money"
                    else "0.00"
                    if col["kind"] == "number"
                    else "General"
                )
        if rows:
            table = Table(displayName="DetalleInforme", ref=sheet.dimensions)
            table.tableStyleInfo = TableStyleInfo(name="TableStyleMedium2", showRowStripes=True)
            sheet.add_table(table)
            for i, c in enumerate(columns, 1):
                if c["key"] in {"cv", "sv", "vac", "progress_variance"}:
                    from openpyxl.utils import get_column_letter

                    letter = get_column_letter(i)
                    sheet.conditional_formatting.add(
                        f"{letter}2:{letter}{len(rows) + 1}",
                        CellIsRule(operator="lessThan", formula=["0"], font=Font(color="B42332")),
                    )
        out = BytesIO()
        from .excel_design import style_workbook

        style_workbook(book, data)
        book.save(out)
        return out.getvalue()
    out = BytesIO()
    styles = getSampleStyleSheet()
    doc = SimpleDocTemplate(
        out, pagesize=landscape(A4), leftMargin=32, rightMargin=32, topMargin=30, bottomMargin=30
    )
    from .brand import logo_drawing

    def date_display(value):
        return datetime.fromisoformat(value).strftime("%d/%m/%Y") if value else "Sin datos"

    elements = [
        logo_drawing(42),
        Spacer(1, 8),
        Paragraph("Delivery Intelligence · " + dataset["title"], styles["Title"]),
        Paragraph(
            escape(
                f"Corte: {date_display(data['reference'])}. Periodo: {date_display(data['filters']['start'])} a {date_display(data['filters']['end'])}. Moneda: {data['currency']}. "
                + (
                    "Escenario sintético; no son resultados empresariales observados."
                    if data["simulation"]
                    else "Datos importados."
                )
            ),
            styles["Normal"],
        ),
        Spacer(1, 14),
    ]
    # Horizontal column bands keep financial tables readable instead of shrinking type.
    bands = (
        [columns]
        if len(columns) <= 8
        else [columns[:2] + columns[i : i + 6] for i in range(2, len(columns), 6)]
    )
    for band in bands:

        def display(value, col):
            if value is None:
                return "No disponible"
            if isinstance(value, (int, float)):
                text = number_label(value)
                return text + (" %" if col["kind"] == "percent" else "")
            return str(value)

        table_rows = [[Paragraph(escape(c["label"]), styles["Normal"]) for c in band]] + [
            [Paragraph(escape(display(row[c["key"]], c)), styles["Normal"]) for c in band]
            for row in rows
        ]
        if not rows:
            table_rows.append(
                [Paragraph("Sin incidencias en el alcance seleccionado.", styles["Normal"])]
                + [""] * (len(band) - 1)
            )
        width = 775 / len(band)
        table = PDFTable(table_rows, colWidths=[width] * len(band), repeatRows=1)
        table.setStyle(
            TableStyle(
                [
                    ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#E7F1FB")),
                    ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                    ("TOPPADDING", (0, 0), (-1, -1), 8),
                    ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
                    (
                        "ROWBACKGROUNDS",
                        (0, 1),
                        (-1, -1),
                        [colors.white, colors.HexColor("#F4F7FA")],
                    ),
                ]
            )
        )
        elements.extend([table, Spacer(1, 16)])
    if dataset["type"] == "quality":
        elements.append(
            Paragraph(escape(data["quality"]["available"]["denominator"]), styles["Normal"])
        )
    else:
        elements.append(
            Paragraph(
                "CV = EV − AC. SV = EV − PV (importe, no días). CPI y SPI se calculan sobre sumas. EAC supone eficiencia de costes constante. Los campos sin denominador se muestran como no disponibles.",
                styles["Normal"],
            )
        )

    def footer(canvas, document):
        canvas.setFont("Helvetica", 9)
        canvas.drawString(32, 16, "Delivery Intelligence")
        canvas.drawRightString(809, 16, f"Página {document.page}")

    doc.build(elements, onFirstPage=footer, onLaterPages=footer)
    return out.getvalue()
