"""Presentacion corporativa de los informes Excel."""

from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.chart import BarChart, Reference
from openpyxl.formatting.rule import CellIsRule
from openpyxl.utils import get_column_letter

NAVY = "0F2A44"
BLUE = "1769AA"
BLUE_LIGHT = "A8C6DF"
TEXT = "101828"
MUTED = "667085"
BORDER = "DCE3EB"
SURFACE = "F4F7FA"
WHITE = "FFFFFF"
GREEN = "216747"
GREEN_BG = "E7F4ED"
RED = "B42332"
RED_BG = "FCE8EB"
AMBER = "946014"

MONEY = '#,##0.00 "€";[Red]-#,##0.00 "€"'
DECIMAL = "0.00"
INTEGER = "#,##0"


def fill(color):
    return PatternFill("solid", fgColor=color)


def style_workbook(book, data):
    unit = "€" if data.get("currency") == "EUR" else data.get("currency", "EUR")
    money = f'#,##0.00 "{unit}";[Red]-#,##0.00 "{unit}"'

    for ws in book:
        ws.sheet_view.showGridLines = True
        ws.sheet_view.zoomScale = 100
        ws.sheet_properties.tabColor = BLUE

        ws.sheet_properties.pageSetUpPr.fitToPage = True
        ws.page_setup.orientation = "landscape"
        ws.page_setup.paperSize = ws.PAPERSIZE_A4
        ws.page_setup.fitToWidth = 1
        ws.page_setup.fitToHeight = 0

        ws.page_margins.left = 0.35
        ws.page_margins.right = 0.35
        ws.page_margins.top = 0.45
        ws.page_margins.bottom = 0.45

        ws.print_title_rows = "1:1"

        ws.oddFooter.center.text = "Delivery Intelligence"
        ws.oddFooter.right.text = "Pagina &P de &N"

        for row in ws.iter_rows():
            ws.row_dimensions[row[0].row].height = 23

            for cell in row:
                if cell.value is None:
                    continue

                numeric = isinstance(cell.value, (int, float))

                cell.font = Font(name="Arial", size=11, color=TEXT)

                cell.alignment = Alignment(
                    vertical="center", horizontal="right" if numeric else "left"
                )

                if cell.row > 1:
                    cell.fill = fill(SURFACE if cell.row % 2 == 0 else WHITE)

                    cell.border = Border(bottom=Side(style="hair", color=BORDER))

        ws.row_dimensions[1].height = 30

        for cell in ws[1]:
            cell.fill = fill(NAVY)

            cell.font = Font(name="Arial", size=11, bold=True, color=WHITE)

            cell.alignment = Alignment(horizontal="left", vertical="center", wrap_text=True)

        for column in ws.columns:
            letter = column[0].column_letter

            length = max(
                (
                    len(str(c.value)) if c.data_type != "f" else 14
                    for c in column
                    if c.value is not None
                ),
                default=12,
            )

            ws.column_dimensions[letter].width = min(42, max(14, length + 4))

        if ws.max_row > 1:
            ws.freeze_panes = "B2"

        # Las tablas ya incorporan su propio autofiltro.
        if ws.tables:
            ws.auto_filter.ref = None

            for table in ws.tables.values():
                if table.tableStyleInfo is not None:
                    table.tableStyleInfo.name = "TableStyleMedium2"
                    table.tableStyleInfo.showRowStripes = True

        # Formatos financieros segun los encabezados.
        for cell in ws[1]:
            label = str(cell.value or "").strip().lower()

            monetary = label in {
                "bac",
                "pv",
                "ev",
                "ac",
                "cv",
                "sv",
                "eac",
                "etc",
                "vac",
                "presupuesto",
                "presupuesto aprobado",
                "valor planificado",
                "valor ganado",
                "coste real",
            }

            ratio = label in {"cpi", "spi", "tcpi"}

            if monetary or ratio:
                for r in range(2, ws.max_row + 1):
                    ws.cell(r, cell.column).number_format = money if monetary else DECIMAL

            if ratio and ws.max_row > 1:
                col = get_column_letter(cell.column)
                target = f"{col}2:{col}{ws.max_row}"

                if label in {"cpi", "spi"}:
                    ws.conditional_formatting.add(
                        target,
                        CellIsRule(
                            operator="lessThan",
                            formula=["1"],
                            fill=fill(RED_BG),
                            font=Font(color=RED, bold=True),
                        ),
                    )

                    ws.conditional_formatting.add(
                        target,
                        CellIsRule(
                            operator="greaterThanOrEqual",
                            formula=["1"],
                            fill=fill(GREEN_BG),
                            font=Font(color=GREEN, bold=True),
                        ),
                    )

    # Resumen ejecutivo.
    summary = book.active

    summary.sheet_properties.tabColor = NAVY
    summary.freeze_panes = None
    summary.auto_filter.ref = None

    summary.column_dimensions["A"].width = 34
    summary.column_dimensions["B"].width = 29
    summary.column_dimensions["C"].width = 4

    summary.row_dimensions[1].height = 38

    summary["A1"].font = Font(name="Arial", size=17, bold=True, color=WHITE)

    summary["B1"].font = Font(name="Arial", size=12, bold=True, color=WHITE)

    for r in range(2, summary.max_row + 1):
        label = str(summary.cell(r, 1).value or "")
        value = summary.cell(r, 2)

        summary.cell(r, 1).font = Font(name="Arial", size=11, bold=True, color=NAVY)

        value.font = Font(name="Arial", size=12, color=TEXT)

        value.alignment = Alignment(
            vertical="center",
            horizontal="right" if isinstance(value.value, (int, float)) else "left",
            wrap_text=True,
        )

        if label.lower() in {
            "presupuesto",
            "presupuesto aprobado",
            "valor planificado",
            "valor ganado",
            "coste real",
            "cv",
            "sv",
            "eac",
            "etc",
            "vac",
        }:
            value.number_format = money

        if label in ("CV", "SV", "VAC"):
            if isinstance(value.value, (int, float)):
                favorable = value.value >= 0
                value.fill = fill(GREEN_BG if favorable else RED_BG)
                value.font = Font(
                    name="Arial", size=12, bold=True, color=GREEN if favorable else RED
                )

        if label in ("CPI", "SPI"):
            value.number_format = DECIMAL

            if isinstance(value.value, (int, float)):
                favorable = value.value >= 1
                value.fill = fill(GREEN_BG if favorable else RED_BG)
                value.font = Font(
                    name="Arial", size=14, bold=True, color=GREEN if favorable else RED
                )

        if label.lower() in ("origen", "procedencia"):
            summary.row_dimensions[r].height = 62

    # Sustituir el grafico anterior por uno legible y editable.
    if "Portafolio" in book.sheetnames:
        portfolio = book["Portafolio"]

        headers = {str(c.value or "").strip().lower(): c.column for c in portfolio[1]}

        def find_column(*names):
            for name in names:
                if name in headers:
                    return headers[name]
            return None

        project_col = find_column("proyecto", "nombre")
        budget_col = find_column("bac", "presupuesto", "presupuesto aprobado")
        cost_col = find_column("ac", "coste real")

        if project_col and budget_col and cost_col and portfolio.max_row > 1:
            chart = BarChart()
            chart.type = "bar"
            chart.grouping = "clustered"
            chart.overlap = 0
            chart.style = 10

            chart.title = "Presupuesto y coste real por proyecto"
            chart.x_axis.title = f"Importe ({unit})"
            chart.y_axis.title = None

            chart.x_axis.numFmt = "#,##0"
            chart.x_axis.scaling.min = 0
            chart.y_axis.scaling.orientation = "maxMin"

            chart.width = 25
            chart.height = max(13, min(30, portfolio.max_row * 1.15))

            chart.legend.position = "b"

            for col in (budget_col, cost_col):
                chart.add_data(
                    Reference(portfolio, min_col=col, min_row=1, max_row=portfolio.max_row),
                    titles_from_data=True,
                )

            chart.set_categories(
                Reference(portfolio, min_col=project_col, min_row=2, max_row=portfolio.max_row)
            )

            for series, color in zip(chart.series, (BLUE_LIGHT, BLUE)):
                series.graphicalProperties.solidFill = color
                series.graphicalProperties.line.noFill = True

            summary._charts.clear()
            summary.add_chart(chart, "D2")

    if "Fórmulas" in book.sheetnames:
        ws = book["Fórmulas"]
        ws.column_dimensions["A"].width = 24
        ws.column_dimensions["B"].width = 85

        for row in ws.iter_rows(min_row=2):
            for cell in row:
                cell.alignment = Alignment(vertical="center", wrap_text=True)
            ws.row_dimensions[row[0].row].height = 32

    if "Calidad de datos" in book.sheetnames:
        ws = book["Calidad de datos"]
        ws.column_dimensions["A"].width = 34
        ws.column_dimensions["B"].width = 65

        for row in ws.iter_rows(min_row=2):
            for cell in row:
                cell.alignment = Alignment(
                    vertical="center",
                    wrap_text=True,
                    horizontal="right" if isinstance(cell.value, (int, float)) else "left",
                )
