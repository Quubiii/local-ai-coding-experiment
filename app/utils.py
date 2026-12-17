"""Drobne funkcje pomocnicze."""
from datetime import datetime, timezone


def to_naive_utc(value: datetime) -> datetime:
    """Normalizuje datę do representacji bez strefy czasowej w UTC.

    SQLite nie przechowuje stref czasowych, więc wszystkie daty w bazie
    trzymamy jako "naive UTC". Daty ze strefą (np. "2026-01-01T12:00:00+02:00")
    są przeliczane na UTC i pozbawiane atrybutu `tzinfo`.
    """
    if value.tzinfo is not None:
        return value.astimezone(timezone.utc).replace(tzinfo=None)
    return value