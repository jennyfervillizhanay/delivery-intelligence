import csv
from io import BytesIO, StringIO
from datetime import datetime
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment
from openpyxl.worksheet.table import Table, TableStyleInfo
from openpyxl.chart import BarChart, Reference
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table as PDFTable, TableStyle
from reportlab.graphics.shapes import Drawing
from xml.sax.saxutils import escape

from .formatting import number_label

COLUMNS = [
    ("id", "ID"),
    ("name", "Proyecto"),
    ("department", "Departamento"),
    ("currency", "Moneda"),
    ("bac", "Presupuesto"),
    ("pv", "PV"),
    ("ev", "EV"),
    ("ac", "Coste real"),
    ("cv", "CV"),
    ("sv", "SV"),
    ("cpi", "CPI"),
    ("spi", "SPI"),
    ("eac", "EAC"),
    ("otd", "OTD %"),
]


def safe(value):
    if isinstance(value, str) and value.lstrip().startswith(("=", "+", "-", "@", "\t", "\r")):
        return "'" + value
    return value


def csv_report(data):
    out = StringIO()
    writer = csv.writer(out)
    writer.writerow([label for _, label in COLUMNS])
    for row in data["projects"]:
        writer.writerow([safe(row.get(k)) for k, _ in COLUMNS])
    return out.getvalue().encode("utf-8-sig")


def xlsx_report(data):
    book = Workbook()
    summary = book.active
    summary.title = "Resumen ejecutivo"
    summary.append(["Delivery Intelligence", "Informe de portafolio"])
    summary.append(["Fecha de referencia", data["reference"]])
    summary.append(
        [
            "Origen",
            "Datos sintéticos reproducibles e importaciones confirmadas"
            if data["simulation"]
            else "Registros importados",
        ]
    )
    summary.append(["Moneda", data["currency"]])
    for key, label in [
        ("bac", "Presupuesto"),
        ("pv", "Valor planificado"),
        ("ev", "Valor ganado"),
        ("ac", "Coste real"),
        ("cv", "CV"),
        ("sv", "SV"),
        ("cpi", "CPI"),
        ("spi", "SPI"),
        ("eac", "EAC"),
        ("etc", "ETC"),
        ("vac", "VAC"),
        ("otd", "Entregas a tiempo %"),
    ]:
        summary.append([label, data["summary"][key]])
    sheet = book.create_sheet("Portafolio")
    sheet.append([label for _, label in COLUMNS])
    for row in data["projects"]:
        sheet.append([safe(row.get(k)) for k, _ in COLUMNS])
    history = book.create_sheet("Históricos")
    history.append(["Fecha", "PV", "EV", "AC"])
    for point in data["history"]:
        history.append(
            [datetime.fromisoformat(point["date"]), point["pv"], point["ev"], point["ac"]]
        )
    dictionary = book.create_sheet("Fórmulas")
    for row in [
        ("Indicador", "Definición"),
        ("CPI", "SUM(EV) / SUM(AC); nulo si AC=0"),
        ("SPI", "SUM(EV) / SUM(PV); nulo si PV=0"),
        ("CV", "EV - AC"),
        ("SV", "EV - PV; importe, no días"),
        ("EAC", "BAC / CPI; eficiencia de costes constante"),
        ("OTD", "100 × entregas puntuales / entregas completadas en periodo"),
    ]:
        dictionary.append(row)
    for ws in book:
        ws.freeze_panes = "A2"
        ws.auto_filter.ref = ws.dimensions
        for cell in ws[1]:
            cell.fill = PatternFill("solid", fgColor="0F2A44")
            cell.font = Font(color="FFFFFF", bold=True)
        for col in ws.columns:
            letter = col[0].column_letter
            ws.column_dimensions[letter].width = min(
                58, max(16, max(len(str(c.value or "")) for c in col) + 2)
            )
        for row in ws.iter_rows(min_row=2):
            for cell in row:
                if isinstance(cell.value, (float, int)):
                    cell.number_format = "#,##0.00;[Red]-#,##0.00"
                    cell.alignment = Alignment(horizontal="right")
                elif isinstance(cell.value, datetime):
                    cell.number_format = "dd/mm/yyyy"
    if sheet.max_row > 1:
        table = Table(displayName="Portafolio", ref=sheet.dimensions)
        table.tableStyleInfo = TableStyleInfo(name="TableStyleMedium2", showRowStripes=True)
        sheet.add_table(table)
        chart = BarChart()
        chart.title = "Presupuesto y coste por proyecto"
        chart.y_axis.title = "Importe (" + data["currency"] + ")"
        chart.add_data(
            Reference(sheet, min_col=5, max_col=5, min_row=1, max_row=sheet.max_row),
            titles_from_data=True,
        )
        chart.add_data(
            Reference(sheet, min_col=8, max_col=8, min_row=1, max_row=sheet.max_row),
            titles_from_data=True,
        )
        chart.set_categories(Reference(sheet, min_col=1, min_row=2, max_row=sheet.max_row))
        chart.width, chart.height = 22, 12
        summary.add_chart(chart, "D2")
    calculation = book.create_sheet("Cálculo EVM")
    calculation.append(["Proyecto", "BAC", "PV", "EV", "AC", "CV", "SV", "CPI", "SPI", "EAC"])
    for i, project in enumerate(data["projects"], 2):
        calculation.append(
            [
                f"='Portafolio'!A{i}",
                f"='Portafolio'!E{i}",
                f"='Portafolio'!F{i}",
                f"='Portafolio'!G{i}",
                f"='Portafolio'!H{i}",
                f"=D{i}-E{i}",
                f"=D{i}-C{i}",
                f'=IF(E{i}=0,"",D{i}/E{i})',
                f'=IF(C{i}=0,"",D{i}/C{i})',
                f'=IF(OR(D{i}=0,E{i}=0),"",B{i}*E{i}/D{i})',
            ]
        )
    operations = book.create_sheet("Rendimiento operativo")
    operations.append(
        [
            "Proyecto",
            "Completadas",
            "Puntuales",
            "OTD",
            "Tiempo total mediano (días)",
            "Tiempo de ciclo mediano (días)",
            "Hitos en plazo",
            "Hitos con vencimiento",
        ]
    )
    for project in data["projects"]:
        operations.append(
            [
                safe(project["name"]),
                project["completed"],
                project["ontime"],
                project["otd"] / 100 if project["otd"] is not None else None,
                project["lead_time"],
                project["cycle_time"],
                project["milestones_ontime"],
                project["milestones"],
            ]
        )
    quality = book.create_sheet("Calidad de datos")
    quality.append(["Métrica", "Valor"])
    for key, label in (
        ("valid", "Filas válidas"),
        ("rejected", "Filas rechazadas"),
        ("total", "Filas evaluadas"),
        ("rate", "Tasa de validez"),
    ):
        quality.append([label, data["quality"][key]])
    quality.append(["Denominador de importación", data["quality"]["denominator"]])
    quality.append([])
    quality.append(["Calidad analítica", "Registros disponibles"])
    available = data["quality"]["available"]
    for key, label in (
        ("total", "Registros evaluados"),
        ("valid", "Registros válidos"),
        ("rejected", "Registros con incidencias"),
    ):
        quality.append([label, available[key]])
    quality.append(
        ["Tasa analítica", available["rate"] / 100 if available["rate"] is not None else None]
    )
    quality.cell(quality.max_row, 2).number_format = "0.0%"
    quality.append(["Denominador analítico", available["denominator"]])
    from openpyxl.workbook.properties import CalcProperties
    from openpyxl.formatting.rule import CellIsRule

    book.calculation = CalcProperties(
        calcMode="autoNoTable",
        fullCalcOnLoad=True,
        iterate=True,
        iterateCount=100,
        iterateDelta=0.001,
    )
    for ws in book:
        ws.sheet_view.showGridLines = False
        ws.sheet_view.zoomScale = 100
        ws.sheet_properties.pageSetUpPr.fitToPage = True
        ws.page_setup.orientation = "landscape"
        ws.page_setup.paperSize = ws.PAPERSIZE_A4
        ws.page_setup.fitToWidth = 1
        ws.page_setup.fitToHeight = 0
        ws.print_title_rows = "1:1"
        ws.freeze_panes = "B2"
        for side in ("left", "right", "top", "bottom"):
            setattr(ws.page_margins, side, 0.25)
        for row in ws:
            ws.row_dimensions[row[0].row].height = 20
            for cell in row:
                cell.font = Font(name="Arial", size=10, color="0F2A44")
                cell.alignment = Alignment(
                    vertical="center",
                    horizontal="right"
                    if isinstance(cell.value, (int, float)) or cell.data_type == "f"
                    else "left",
                )
        for cell in ws[1]:
            cell.fill = PatternFill("solid", fgColor="0F2A44")
            cell.font = Font(name="Arial", size=10, bold=True, color="FFFFFF")
            cell.alignment = Alignment(vertical="center", horizontal="center")
        ws.auto_filter.ref = ws.dimensions
        for column in ws.columns:
            key = column[0].column_letter
            current = ws.column_dimensions[key].width
            ws.column_dimensions[key].width = max(
                current,
                min(
                    70,
                    max(
                        len(str(cell.value or "")) if cell.data_type != "f" else 14
                        for cell in column
                    )
                    + 3,
                ),
            )
    quality["B5"] = data["quality"]["rate"] / 100 if data["quality"]["rate"] is not None else None
    quality["B5"].number_format = "0.0%"
    summary["B2"] = datetime.fromisoformat(data["reference"]) if data["reference"] else None
    summary["B2"].number_format = "dd/mm/yyyy"
    unit = "€" if data["currency"] == "EUR" else data["currency"]
    for ws, cols in ((sheet, [5, 6, 7, 8, 9, 10, 13]), (calculation, [2, 3, 4, 5, 6, 7, 10])):
        for col in cols:
            for i in range(2, ws.max_row + 1):
                ws.cell(i, col).number_format = f'#,##0.00 "{unit}";[Red]-#,##0.00 "{unit}"'
    for row_number in [5, 6, 7, 8, 9, 10, 13, 14, 15]:
        summary.cell(row_number, 2).number_format = f'#,##0.00 "{unit}";[Red]-#,##0.00 "{unit}"'
    quality.column_dimensions["A"].width = 30
    for row in [6, quality.max_row]:
        quality.cell(row, 2).alignment = Alignment(wrap_text=True, vertical="center")
        quality.row_dimensions[row].height = 50
    summary.freeze_panes = None
    summary.auto_filter.ref = None
    summary.column_dimensions["A"].width = 28
    summary.column_dimensions["B"].width = 24
    summary["B16"] = data["summary"]["otd"] / 100 if data["summary"]["otd"] is not None else None
    summary["B16"].number_format = "0.0%"
    for i, project in enumerate(data["projects"], 2):
        sheet.cell(i, 14, project["otd"] / 100 if project["otd"] is not None else None)
        sheet.cell(i, 14).number_format = "0.0%"
        operations.cell(i, 4).number_format = "0.0%"
        operations.cell(i, 5).number_format = "0.0"
        operations.cell(i, 6).number_format = "0.0"
        for j in range(2, 11):
            calculation.cell(i, j).number_format = (
                "0.00" if j in (8, 9) else f'#,##0.00 "{unit}";[Red]-#,##0.00 "{unit}"'
            )
    calculation.column_dimensions["A"].width = 18
    if data["projects"]:
        calculation.conditional_formatting.add(
            f"F2:G{calculation.max_row}",
            CellIsRule(
                operator="lessThan",
                formula=["0"],
                fill=PatternFill("solid", fgColor="FCE8EB"),
                font=Font(color="B42332"),
            ),
        )
        from openpyxl.chart.series import SeriesLabel

        for series, color, label in zip(
            chart.series, ("8190A3", "1769AA"), ("Presupuesto", "Coste real")
        ):
            series.graphicalProperties.solidFill = color
            series.title = SeriesLabel(v=label)
    dictionary.column_dimensions["B"].width = 78
    quality.column_dimensions["B"].width = 70
    quality["B6"].alignment = Alignment(wrap_text=True, vertical="center")
    quality.row_dimensions[6].height = 40
    out = BytesIO()
    from .excel_design import style_workbook

    style_workbook(book, data)
    book.save(out)
    return out.getvalue()


def pdf_report(data):
    from reportlab.platypus import PageBreak
    from reportlab.graphics.shapes import Line, PolyLine, String, Rect

    out = BytesIO()
    doc = SimpleDocTemplate(
        out, pagesize=landscape(A4), rightMargin=32, leftMargin=32, topMargin=30, bottomMargin=32
    )
    styles = getSampleStyleSheet()
    styles.add(
        ParagraphStyle(
            name="Brand",
            fontSize=22,
            leading=27,
            textColor=colors.HexColor("#0F2A44"),
            spaceAfter=12,
        )
    )
    styles.add(ParagraphStyle(name="TableText", fontSize=9, leading=12))

    def num(value, decimals=2):
        return number_label(value, decimals, missing="N/D")

    def date_display(value):
        return datetime.fromisoformat(value).strftime("%d/%m/%Y") if value else "Sin datos"

    s = data["summary"]
    from .brand import logo_drawing

    mark = logo_drawing(42)
    title = PDFTable(
        [[mark, Paragraph("Delivery Intelligence", styles["Brand"])]], colWidths=[55, 720]
    )
    title.setStyle(
        TableStyle([("VALIGN", (0, 0), (-1, -1), "MIDDLE"), ("LEFTPADDING", (0, 0), (-1, -1), 0)])
    )
    subtitle = Paragraph("Informe ejecutivo de portafolio", styles["Heading2"])
    note = Paragraph(
        escape(
            f"Corte {'simulado' if data.get('reference_simulation', data.get('simulation')) else 'analítico'}: {date_display(data['reference'])}. Moneda: {data['currency']}. Generado: {date_display(data.get('current_date'))}."
        ),
        styles["Normal"],
    )
    period = data.get("filters", {})
    period_note = Paragraph(
        escape(
            f"Periodo operativo: {date_display(period.get('start'))} a {date_display(period.get('end'))}. Proyectos seleccionados: {len(data['projects'])}."
        ),
        styles["Normal"],
    )
    kpis = PDFTable(
        [
            ["Presupuesto", "Coste real", "CPI", "SPI", "Entregas a tiempo"],
            [
                num(s["bac"], 2),
                num(s["ac"], 2),
                num(s["cpi"]),
                num(s["spi"]),
                num(s["otd"], 1) + " %",
            ],
        ],
        colWidths=[155] * 5,
    )
    kpis.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#E7F1FB")),
                ("TEXTCOLOR", (0, 0), (-1, -1), colors.HexColor("#0F2A44")),
                ("FONTNAME", (0, 1), (-1, 1), "Helvetica-Bold"),
                ("FONTSIZE", (0, 1), (-1, 1), 16),
                ("TOPPADDING", (0, 0), (-1, -1), 10),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 10),
            ]
        )
    )
    chart = Drawing(775, 205)
    chart.add(Rect(0, 0, 775, 205, fillColor=colors.HexColor("#F7F9FC"), strokeColor=None))
    history = data["history"]
    maximum = max((p[k] for p in history for k in ("pv", "ev", "ac")), default=1) or 1
    for n in range(5):
        y = 35 + n * 34
        chart.add(Line(58, y, 745, y, strokeColor=colors.HexColor("#E4E7EC"), strokeWidth=0.5))
        chart.add(
            String(
                49,
                y - 3,
                num(maximum * n / 4 / 1000000, 1) + " M",
                textAnchor="end",
                fontSize=8,
                fillColor=colors.HexColor("#667085"),
            )
        )
    for key, label, shade in (
        ("pv", "PV: planificado", "#8190A3"),
        ("ev", "EV: ganado", "#1769AA"),
        ("ac", "AC: real", "#76A9D8"),
    ):
        points = []
        for i, point in enumerate(history):
            points.extend(
                [58 + i * 687 / max(1, len(history) - 1), 35 + point[key] / maximum * 136]
            )
        if len(points) > 2:
            chart.add(PolyLine(points, strokeColor=colors.HexColor(shade), strokeWidth=2))
        x = {"pv": 220, "ev": 355, "ac": 475}[key]
        chart.add(Line(x, 12, x + 17, 12, strokeColor=colors.HexColor(shade), strokeWidth=2))
        chart.add(String(x + 23, 9, label, fontSize=9))
    for i, point in enumerate(history):
        chart.add(
            String(
                58 + i * 687 / max(1, len(history) - 1),
                22,
                point["date"][5:7],
                textAnchor="middle",
                fontSize=8,
            )
        )
    elements = [
        title,
        subtitle,
        note,
        period_note,
        Spacer(1, 18),
        kpis,
        Spacer(1, 18),
        Paragraph("Evolución del valor ganado", styles["Heading3"]),
        chart,
        Spacer(1, 12),
        Paragraph(
            escape(
                f"CV: {num(s['cv'])} {data['currency']}. SV: {num(s['sv'])} {data['currency']}. Estimación al finalizar: {num(s['eac'])} {data['currency']}."
            ),
            styles["Normal"],
        ),
        Spacer(1, 10),
        Paragraph(
            "CPI = EV / AC. SPI = EV / PV. Los cocientes se calculan sobre sumas comparables. EAC supone eficiencia de costes constante. SV es un importe monetario. Los valores financieros son acumulados a la fecha de corte.",
            styles["Normal"],
        ),
        PageBreak(),
        Paragraph("Rendimiento por proyecto", styles["Heading2"]),
    ]
    headers = ["Proyecto", "Estado", "BAC", "PV", "EV", "AC", "CPI", "SPI"]
    rows = [headers] + [
        [
            Paragraph(escape(p["name"]), styles["TableText"]),
            Paragraph(escape(p["status"]), styles["TableText"]),
            *[num(p[k], 2) for k in ("bac", "pv", "ev", "ac", "cpi", "spi")],
        ]
        for p in data["projects"]
    ]
    table = PDFTable(
        rows, colWidths=[190, 100, 100, 100, 100, 100, 42, 42], repeatRows=1, hAlign="LEFT"
    )
    table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0F2A44")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 9),
                ("ALIGN", (2, 0), (-1, -1), "RIGHT"),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("TOPPADDING", (0, 0), (-1, -1), 8),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.HexColor("#F4F7FA"), colors.white]),
            ]
        )
    )
    elements += [
        table,
        Spacer(1, 18),
        Paragraph("Rendimiento operativo y calidad", styles["Heading3"]),
        Paragraph(
            escape(
                f"Entregas completadas: {s['throughput']} entregas. Tiempo total mediano: {num(s['lead_time'], 1)} días. Tiempo de ciclo mediano: {num(s['cycle_time'], 1)} días. Importaciones: {data['quality']['valid']} filas válidas de {data['quality']['total']} evaluadas. La semilla sintética se excluye de la tasa de importación. Calidad analítica: {data['quality']['available']['valid']} válidos de {data['quality']['available']['total']} registros evaluados."
            ),
            styles["Normal"],
        ),
    ]

    def footer(canvas, _doc):
        canvas.setFont("Helvetica", 9)
        canvas.setFillColor(colors.HexColor("#667085"))
        canvas.drawString(
            32, 18, "Delivery Intelligence | Inteligencia de negocio PMO | Datos de demostración"
        )
        canvas.drawRightString(809, 18, f"Página {canvas.getPageNumber()}")

    doc.build(elements, onFirstPage=footer, onLaterPages=footer)
    return out.getvalue()
