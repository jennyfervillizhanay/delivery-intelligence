from datetime import date


def safe_date(value):
    try:
        return date.fromisoformat(value) if value else None
    except (ValueError, TypeError):
        return None


def source_key(value):
    return (
        "import:" + value.removeprefix("Importación ")
        if value.startswith("Importación ")
        else "demo:42"
        if value == "Semilla sintética 42"
        else value
    )


def health_status(cpi, spi):
    values = [v for v in (cpi, spi) if v is not None]
    return (
        "Sin evaluación"
        if not values
        else "Crítico"
        if min(values) < 0.9
        else "En vigilancia"
        if min(values) < 1
        else "Saludable"
    )
