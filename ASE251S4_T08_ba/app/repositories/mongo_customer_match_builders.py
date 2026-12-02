"""MongoDB ``$match`` builders for customer filters with bilingual fields."""

from typing import Any, Dict, Optional

from app.schemas.filter_schemas import CustomerFilters


def build_customer_match_stage(filters: Optional[CustomerFilters] = None) -> Dict[str, Any]:
    """Build the customer match stage with bilingual field compatibility.

    Args:
        filters: Optional customer country, city, type, and active status.

    Returns:
        MongoDB match filter dictionary.
    """
    active = filters.active if filters and filters.active is not None else True
    match_condition: Dict[str, Any] = {"active": active}
    if not filters:
        return match_condition
    if filters.country:
        match_condition["$or"] = [{"country": filters.country}, {"pais": filters.country}]
    _append_customer_type_and_city(match_condition, filters)
    return match_condition


def _append_customer_type_and_city(
    match_condition: Dict[str, Any], filters: CustomerFilters
) -> None:
    """Append city and customer-type compatibility clauses."""
    for attribute, english, spanish in (
        ("city", "city", "ciudad"),
        ("customer_type", "customerType", "tipoCliente"),
    ):
        value = getattr(filters, attribute)
        if value:
            clause = {"$or": [{english: value}, {spanish: value}]}
            updated = _append_or_clause(dict(match_condition), clause)
            match_condition.clear()
            match_condition.update(updated)


def _append_or_clause(match_condition: Dict[str, Any], clause: Dict[str, Any]) -> Dict[str, Any]:
    """Combine an existing match condition with an additional OR clause."""
    if not match_condition:
        return clause
    if "$and" in match_condition:
        match_condition["$and"].append(clause)
        return match_condition
    return {"$and": [match_condition, clause]}


def build_customer_kpi_match(filters: Optional[CustomerFilters]) -> Dict[str, Any]:
    """Build the non-active customer filter used by KPI counts.

    Args:
        filters: Optional customer dimension filters.

    Returns:
        MongoDB match filter omitting the active status flag.
    """
    match_condition: Dict[str, Any] = {}
    if not filters:
        return match_condition
    for attribute, english, spanish in (
        ("country", "country", "pais"),
        ("city", "city", "ciudad"),
        ("customer_type", "customerType", "tipoCliente"),
    ):
        value = getattr(filters, attribute)
        if value:
            match_condition = _append_or_clause(
                match_condition, {"$or": [{english: value}, {spanish: value}]}
            )
    return match_condition
