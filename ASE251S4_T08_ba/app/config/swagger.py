"""Swagger/OpenAPI configuration for the Analytics Backend API."""

from typing import Any, Dict, List

SWAGGER_CONFIG: Dict[str, Any] = {
    "title": "Backend Analítico ASE251S4_T08_ba",
    "description": (
        "## Servicios analíticos orientados a la toma de decisiones empresariales\n\n"
        "Documentación oficial de los servicios analíticos para el proyecto "
        "**ASE251S4_T08_ba** (Valle Grande).\n\n"
        "### Arquitectura en Capas\n"
        "```\nroutes -> services -> repositories -> database\n```\n\n"
        "### Stack Tecnológico\n"
        "- **FastAPI** + **Uvicorn** para API REST asíncrona\n"
        "- **Motor/PyMongo** para MongoDB\n"
        "- **PyODBC** para SQL Server\n"
    ),
    "version": "1.0.0",
    "docs_url": "/docs",
    "redoc_url": "/redoc",
}


TAGS_METADATA: List[Dict[str, Any]] = [
    {
        "name": "Productos",
        "description": (
            "Indicadores analíticos de productos e inventario: resúmenes por "
            "categoría, alertas de stock, rotación, valoración y origen."
        ),
    },
    {
        "name": "Clientes",
        "description": (
            "Indicadores analíticos de cartera de clientes: KPIs, cobertura "
            "geográfica, segmentación comercial y ranking de potencial."
        ),
    },
    {
        "name": "Agroquímicos",
        "description": (
            "Indicadores analíticos fitosanitarios: fabricantes, categorías, "
            "alertas SENASA, ingredientes activos y aplicaciones en campo."
        ),
    },
    {
        "name": "Pedidos",
        "description": (
            "Indicadores analíticos de pedidos y cumplimiento: historial por "
            "cliente con tasas de entrega y cancelación."
        ),
    },
]


CORS_CONFIG: Dict[str, Any] = {
    "allow_origins": ["*"],
    "allow_credentials": False,
    "allow_methods": ["*"],
    "allow_headers": ["*"],
}


def get_openapi_schema_config() -> Dict[str, Any]:
    """Return the complete FastAPI Swagger/OpenAPI configuration dictionary.

    Returns:
        Dictionary containing Swagger configuration and OpenAPI tag metadata.
    """
    return {
        **SWAGGER_CONFIG,
        "openapi_tags": TAGS_METADATA,
    }
