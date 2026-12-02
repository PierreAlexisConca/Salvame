"""Pure SQL statement builders for the analytics repositories.

The builders own no business rules: they translate filter values into
parameterized ``SELECT`` statements and return the statement with its ordered
parameter list. Implementations are grouped by domain in ``sql_builders``.
"""

from app.repositories.sqlserver.sql_builders.applications import (
    get_agrochemical_application_details_query,
    get_agrochemical_applications_query,
    get_application_efficiency_query,
    get_applications_by_period_query,
    get_field_history_query,
    get_most_used_agrochemicals_query,
)
from app.repositories.sqlserver.sql_builders.transactions import (
    get_active_records_query,
    get_customer_orders_detailed_query,
    get_customer_orders_query,
    get_inventory_rotation_query,
    get_stock_movements_valued_query,
)

__all__ = [
    "get_inventory_rotation_query",
    "get_customer_orders_query",
    "get_stock_movements_valued_query",
    "get_active_records_query",
    "get_customer_orders_detailed_query",
    "get_agrochemical_applications_query",
    "get_agrochemical_application_details_query",
    "get_applications_by_period_query",
    "get_most_used_agrochemicals_query",
    "get_application_efficiency_query",
    "get_field_history_query",
]
