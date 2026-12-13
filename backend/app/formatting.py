"""Decimal presentation consistent with Intl.NumberFormat and Excel formats."""

from decimal import Decimal, ROUND_HALF_UP


def number_label(value, decimals=2, missing="No disponible"):
    if value is None:
        return missing
    rounded = Decimal(str(value)).quantize(Decimal(1).scaleb(-decimals), rounding=ROUND_HALF_UP)
    return f"{rounded:,.{decimals}f}".replace(",", "X").replace(".", ",").replace("X", ".")
