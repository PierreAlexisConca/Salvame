"""Profile builders for customer KPIs and geographic/commercial groupings."""

from collections import Counter
from typing import Any, Dict, List

from app.services.analytics import metrics


def build_kpis(
    total: int, active: int, inactive: int, countries: list[Any], customer_types: list[Any]
) -> Dict[str, Any]:
    """Build the customer KPI document from raw aggregation counts.

    Args:
        total: Total customer count.
        active: Active customer count.
        inactive: Inactive customer count.
        countries: Distinct active country names.
        customer_types: Distinct active customer commercial types.

    Returns:
        Formatted customer KPI dictionary.
    """
    return {
        "totalCustomers": total,
        "clientesActivos": active,
        "clientesInactivos": inactive,
        "totalPaises": len(countries),
        "totalTiposCliente": len(customer_types),
        "tasaActividad": metrics.calculate_activity_rate(active, total),
    }


def build_customers_by_country_rows(raw_customers: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Group raw customer documents by country and count active members.

    Args:
        raw_customers: Raw customer documents from MongoDB.

    Returns:
        Country summary rows sorted by descending customer count.
    """
    counts = Counter(customer.get("country") for customer in raw_customers)
    rows = [{"country": country, "totalCustomers": total} for country, total in counts.items()]
    return sorted(rows, key=lambda row: row["totalCustomers"], reverse=True)


def build_customers_by_type_rows(raw_customers: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Group raw customer documents by commercial type with percentage share.

    Args:
        raw_customers: Raw customer documents from MongoDB.

    Returns:
        Customer-type segmentation rows sorted by descending customer count.
    """
    counts = Counter(customer.get("customerType") for customer in raw_customers)
    total_customers = len(raw_customers)
    rows = [
        {
            "customerType": customer_type,
            "totalCustomers": count,
            "porcentaje": metrics.calculate_percentage(count, total_customers),
        }
        for customer_type, count in counts.items()
    ]
    return sorted(rows, key=lambda row: row["totalCustomers"], reverse=True)


def build_customers_by_city_rows(raw_customers: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Group raw customer documents by city and country with percentage share.

    Args:
        raw_customers: Raw customer documents from MongoDB.

    Returns:
        City summary rows sorted by descending customer count.
    """
    counts = Counter((customer.get("city"), customer.get("country")) for customer in raw_customers)
    total_customers = len(raw_customers)
    rows = [
        {
            "city": city,
            "country": country,
            "totalCustomers": count,
            "porcentaje": metrics.calculate_percentage(count, total_customers),
        }
        for (city, country), count in counts.items()
    ]
    return sorted(rows, key=lambda row: row["totalCustomers"], reverse=True)
