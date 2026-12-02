from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables and ``.env``.

    Added CORS_ALLOWED_ORIGINS env var for runtime configuration of allowed origins.
    """
    
    # Existing fields ... (keep unchanged) 

    """Application settings loaded from environment variables and ``.env``.

    Attributes:
        APP_NAME: Public application name.
        APP_VERSION: Deployed application version.
        API_PREFIX: Prefix shared by every analytics route.
        MONGODB_URI: MongoDB connection URI.
        DATABASE_NAME: MongoDB database name.
        SQLSERVER_ENABLED: Whether SQL Server integrations are active.
        CORS_ORIGINS: Origins accepted by the CORS middleware.
    """

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    APP_NAME: str = "Backend Analítico ASE251S4_T08_ba"
    APP_VERSION: str = "1.0.0"
    API_PREFIX: str = "/api/v1"
    PORT: int = 8000

    MONGODB_URI: str = "mongodb://localhost:27017/db_agrochemicals"
    DATABASE_NAME: str = "db_agrochemicals"

    SQLSERVER_ENABLED: bool = True
    SQLSERVER_HOST: str = "localhost"
    SQLSERVER_PORT: int = 1433
    SQLSERVER_DATABASE: str = "avsa_db"
    SQLSERVER_USER: str = "sa"
    SQLSERVER_PASSWORD: str = ""
    SQLSERVER_DRIVER: str = "ODBC Driver 18 for SQL Server"
    SQLSERVER_TIMEOUT: int = 5
    SQLSERVER_ORDERS_TABLE: str = "customer_orders_s4"
    SQLSERVER_ORDER_DETAILS_TABLE: str = "customer_order_details_s4"
    SQLSERVER_MOVEMENTS_TABLE: str = "product_stock_movements"
    SQLSERVER_APPLICATIONS_TABLE: str = "agrochemical_applications"
    SQLSERVER_APPLICATION_DETAILS_TABLE: str = "agrochemical_application_details"

    CORS_ORIGINS: list[str] = ["*"]
    # Comma‑separated list of allowed origins for CORS at runtime.
    CORS_ALLOWED_ORIGINS: str = ""

    @property
    def cors_origins(self) -> list[str]:
        """Return allowed CORS origins.

        Uses CORS_ALLOWED_ORIGINS env var if set; otherwise falls back to
        the legacy CORS_ORIGINS list.
        """
        if self.CORS_ALLOWED_ORIGINS:
            # split by comma, strip whitespace, ignore empty entries
            return [o.strip() for o in self.CORS_ALLOWED_ORIGINS.split(",") if o.strip()]
        return self.CORS_ORIGINS

    # Kafka: bootstrap inyectado desde ConfigMap (variable KAFKA_BOOTSTRAP)
    KAFKA_BOOTSTRAP: str = "localhost:9092"
    # Consumer group fijo: Kafka asigna 1 particion por replica del pod
    KAFKA_CONSUMER_GROUP: str = "avsa-analitico-group"


settings = Settings()
