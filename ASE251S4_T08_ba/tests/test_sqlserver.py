"""Unit tests for SQL Server utility functions."""

from datetime import date, datetime
from decimal import Decimal

import pytest

from app.repositories.sqlserver import (
    SQLServerConfig,
    SQLServerUnavailable,
    build_connection_string,
    build_pagination_query,
    get_table_exists_query,
    is_sqlserver_available,
    serialize_value,
    validate_query_safety,
)


def _dev_config() -> SQLServerConfig:
    """Return a representative development SQL Server configuration."""
    return SQLServerConfig(
        driver="ODBC Driver 18 for SQL Server",
        host="localhost",
        port=1433,
        database="test_db",
        user="sa",
        password="password123",
    )


class TestSQLServerUtils:
    """Test suite for SQL Server utility functions."""

    @pytest.mark.unit
    def test_serialize_decimal_value(self) -> None:
        """Test serialization of Decimal values."""
        serialized = serialize_value(Decimal("123.45"))
        assert isinstance(serialized, float)
        assert serialized == 123.45

    @pytest.mark.unit
    def test_serialize_datetime_value(self) -> None:
        """Test serialization of datetime values."""
        serialized = serialize_value(datetime(2026, 11, 7, 16, 30, 0))
        assert isinstance(serialized, str)
        assert serialized == "2026-11-07T16:30:00"

    @pytest.mark.unit
    def test_serialize_date_value(self) -> None:
        """Test serialization of date values."""
        serialized = serialize_value(date(2026, 11, 7))
        assert isinstance(serialized, str)
        assert serialized == "2026-11-07"

    @pytest.mark.unit
    def test_serialize_regular_value(self) -> None:
        """Test that scalar values pass through unchanged."""
        assert serialize_value("test") == "test"
        assert serialize_value(123) == 123
        assert serialize_value(45.67) == 45.67
        assert serialize_value(None) is None

    @pytest.mark.unit
    def test_build_connection_string_dev_mode_identity(self) -> None:
        """Test connection string identity fields for development."""
        conn_str = build_connection_string(_dev_config(), encrypt=False, trust_certificate=True)
        assert "DRIVER={ODBC Driver 18 for SQL Server}" in conn_str
        assert "SERVER=localhost,1433" in conn_str
        assert "DATABASE=test_db" in conn_str
        assert "UID=sa" in conn_str

    @pytest.mark.unit
    def test_build_connection_string_dev_mode_security(self) -> None:
        """Development connections disable encryption and trust certificate."""
        conn_str = build_connection_string(_dev_config(), encrypt=False, trust_certificate=True)
        assert "PWD=password123" in conn_str
        assert "Encrypt=no" in conn_str
        assert "TrustServerCertificate=yes" in conn_str

    @pytest.mark.unit
    def test_build_connection_string_prod_mode(self) -> None:
        """Test connection string security flags for production."""
        config = SQLServerConfig(
            driver="ODBC Driver 18 for SQL Server",
            host="prod.server.com",
            port=1433,
            database="prod_db",
            user="app_user",
            password="secure_pass",
        )
        conn_str = build_connection_string(config, encrypt=True, trust_certificate=False)
        assert "Encrypt=yes" in conn_str
        assert "TrustServerCertificate=no" in conn_str

    @pytest.mark.unit
    def test_validate_query_safety_select_allowed(self) -> None:
        """Test that SELECT queries are allowed."""
        allowed_queries = [
            "SELECT * FROM orders",
            "SELECT id, name FROM customers WHERE active = 1",
            "select count(*) from products",
            "  SELECT  *  FROM  orders  ",
        ]
        for query in allowed_queries:
            assert validate_query_safety(query) is True

    @pytest.mark.unit
    def test_validate_query_safety_write_operations_blocked(self) -> None:
        """Test that write operations are blocked."""
        dangerous_queries = [
            "DELETE FROM orders",
            "UPDATE customers SET active = 0",
            "INSERT INTO products VALUES (1, 'Test')",
            "DROP TABLE orders",
            "CREATE TABLE test (id INT)",
            "ALTER TABLE orders ADD COLUMN test VARCHAR(50)",
            "TRUNCATE TABLE orders",
            "EXEC sp_executesql @query",
        ]
        for query in dangerous_queries:
            with pytest.raises(ValueError, match="Write operations not allowed"):
                validate_query_safety(query)

    @pytest.mark.unit
    def test_build_pagination_query(self) -> None:
        """Test pagination query builder with explicit offset and limit."""
        paginated = build_pagination_query(
            "SELECT * FROM orders ORDER BY order_date DESC", offset=10, limit=20
        )
        assert "OFFSET 10 ROWS" in paginated
        assert "FETCH NEXT 20 ROWS ONLY" in paginated

    @pytest.mark.unit
    def test_build_pagination_query_requires_order_by(self) -> None:
        """Test that pagination requires ORDER BY clause."""
        with pytest.raises(ValueError, match="must contain ORDER BY"):
            build_pagination_query("SELECT * FROM orders", offset=0, limit=10)

    @pytest.mark.unit
    def test_get_table_exists_query(self) -> None:
        """Test table existence query generator."""
        query = get_table_exists_query("customer_orders_s4")
        assert "INFORMATION_SCHEMA.TABLES" in query
        assert "customer_orders_s4" in query
        assert "COUNT(*)" in query

    @pytest.mark.unit
    def test_is_sqlserver_available_and_exception(self) -> None:
        """Test SQL Server availability flag and unavailable exception."""
        assert isinstance(is_sqlserver_available(), bool)
        with pytest.raises(SQLServerUnavailable):
            raise SQLServerUnavailable("Test error message")
