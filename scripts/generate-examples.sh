#!/usr/bin/env sh
set -eu
cd "$(dirname "$0")/.."
docker compose run --rm --no-deps -v "$PWD/examples:/export" api python - <<'PY'
from pathlib import Path
from app.db import SessionLocal
from app.analytics import dashboard
from app.reports import pdf_report, xlsx_report, csv_report
from app.dimensional import dimensional_export
from app.report_builder import report_dataset, render_report
selected = dict(start='2026-01-01', end='2026-12-31', department='', project='', status='', program='', currency='EUR')
with SessionLocal() as db:
    data = dashboard(db, **selected)
    for suffix, render in [('pdf', pdf_report), ('xlsx', xlsx_report), ('csv', csv_report)]:
        Path('/export/portfolio-demo.' + suffix).write_bytes(render(data))
    for kind in ('financial', 'quality'):
        dataset = report_dataset(data, kind)
        for suffix in ('pdf', 'xlsx'):
            Path(f'/export/{kind}-demo.{suffix}').write_bytes(render_report(data, dataset, suffix))
    Path('/export/power-bi-dataset.zip').write_bytes(dimensional_export(db, selected))
print('Ejemplos generados con los datos persistidos de esta instalación.')
PY
