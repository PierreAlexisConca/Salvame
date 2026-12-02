"""Shared serialization utilities for database values.

Converts SQL Server and other database types to JSON-compatible Python values.
"""

from datetime import date, datetime
from decimal import Decimal
from typing import Any


def serialize_value(value: Any) -> Any:
    """Convert database scalar types into JSON-serializable Python values.

    Args:
        value: Raw column value returned by a database cursor.

    Returns:
        JSON-serializable Python value (str, int, float, bool, None).
    """
    if value is None:
        return None
    if isinstance(value, Decimal):
        return float(value)
    if isinstance(value, (date, datetime)):
        return value.isoformat()
    if isinstance(value, (str, int, float, bool)):
        return value
    return str(value)


def serialize_row(row: tuple, columns: list[str]) -> dict[str, Any]:
    """Serialize a database row tuple into a dictionary with column names.

    Args:
        row: Tuple of raw values from the database row.
        columns: Column names from the cursor description.

    Returns:
        Dictionary mapping each column name to its serialized value.
    """
    return {column: serialize_value(value) for column, value in zip(columns, row)}


__all__ = ["serialize_value", "serialize_row"]
