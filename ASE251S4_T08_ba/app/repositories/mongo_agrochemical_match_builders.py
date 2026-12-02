"""MongoDB ``$match`` builders for agrochemical catalog filters."""

from typing import Any, Dict, Optional

from app.schemas.filter_schemas import AgrochemicalFilters


def build_agrochemical_match_stage(
    filters: Optional[AgrochemicalFilters] = None,
) -> Dict[str, Any]:
    """Build the active-agrochemical match stage with optional filters.

    Args:
        filters: Optional agrochemical text, numeric range, and expiry filters.

    Returns:
        MongoDB match filter dictionary.
    """
    match_condition: Dict[str, Any] = {"active": True}
    if filters:
        _append_agrochemical_text_filters(match_condition, filters)
        _append_agrochemical_range_filters(match_condition, filters)
        _append_expiry_filters(match_condition, filters)
    return match_condition


def _append_agrochemical_text_filters(
    match_condition: Dict[str, Any], filters: AgrochemicalFilters
) -> None:
    """Append category, manufacturer, and active-ingredient filters."""
    if filters.category:
        match_condition["category"] = filters.category
    for attribute, field in (
        ("manufacturer", "manufacturer"),
        ("active_ingredient", "activeIngredient"),
    ):
        value = getattr(filters, attribute)
        if value:
            match_condition[field] = {"$regex": value, "$options": "i"}


def _append_agrochemical_range_filters(
    match_condition: Dict[str, Any], filters: AgrochemicalFilters
) -> None:
    """Append waiting-period and dose range filters."""
    for field, minimum, maximum in (
        ("waitingPeriodDays", filters.minimum_waiting_period, filters.maximum_waiting_period),
        ("maxDose", filters.minimum_dose, filters.maximum_dose),
    ):
        bounds = _range_bounds(minimum, maximum)
        if bounds:
            match_condition[field] = bounds


def _range_bounds(minimum: Any, maximum: Any) -> Dict[str, Any]:
    """Return the MongoDB bounds for one numeric range."""
    bounds: Dict[str, Any] = {}
    if minimum is not None:
        bounds["$gte"] = minimum
    if maximum is not None:
        bounds["$lte"] = maximum
    return bounds


def _append_expiry_filters(match_condition: Dict[str, Any], filters: AgrochemicalFilters) -> None:
    """Append normalized SENASA expiry bounds."""
    expiry: Dict[str, str] = {}
    if filters.expiration_date_from is not None:
        expiry["$gte"] = filters.expiration_date_from.isoformat()
    if filters.expiration_date_to is not None:
        expiry["$lte"] = filters.expiration_date_to.isoformat()
    if expiry:
        match_condition["registrationExpiry"] = expiry
