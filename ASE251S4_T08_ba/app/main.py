from contextlib import asynccontextmanager
from urllib.parse import parse_qsl, urlencode

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, RedirectResponse
from prometheus_fastapi_instrumentator import Instrumentator

from app.config.business_constants import HTTP_BAD_REQUEST, OPENAPI_VALIDATION_ERROR_CODE
from app.config.settings import settings
from app.config.swagger import get_openapi_schema_config
from app.config.cors import get_cors_config
from app.database.connection import close_mongo_connection, connect_to_mongo
from app.kafka.consumer import start_kafka_consumer, stop_kafka_consumer
from app.routes.analytics import router as analytics_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Connect to MongoDB and Kafka on startup; close both on shutdown."""
    del app
    await connect_to_mongo()
    await start_kafka_consumer()
    try:
        yield
    finally:
        await stop_kafka_consumer()
        await close_mongo_connection()


app = FastAPI(
    **get_openapi_schema_config(),
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    **get_cors_config(),
)

app.include_router(analytics_router, prefix=settings.API_PREFIX)
# Support legacy prefix /v1/api/analytics as well
app.include_router(analytics_router, prefix="/v1/api")

# ------------------------------------------------------------------
# Prometheus: instrumenta automaticamente todas las rutas HTTP.
# Expone el endpoint GET /metrics en formato Prometheus text.
# ------------------------------------------------------------------
Instrumentator(
    should_group_status_codes=False,
    excluded_handlers=["/metrics", "/health", "/docs", "/openapi.json"],
).instrument(app).expose(app, endpoint="/metrics", include_in_schema=False)


@app.get("/health", include_in_schema=False)
async def health():
    """Health check para las probes de Kubernetes (liveness y readiness)."""
    return {"status": "ok"}


LEGACY_QUERY_ALIASES = {
    "anio": "year",
    "mes": "month",
    "categoria": "category",
    "estado": "status",
    "fechaDesde": "startDate",
    "fechaHasta": "endDate",
    "fecha_desde": "startDate",
    "fecha_hasta": "endDate",
    "pais": "country",
    "ciudad": "city",
    "tipoCliente": "customerType",
    "codigo": "customer_code",
}


@app.middleware("http")
async def normalize_legacy_query_params(request: Request, call_next):
    """Translate historical Spanish query keys into current public aliases.

    Args:
        request: Incoming ASGI request with the original query string.
        call_next: Next middleware or route handler in the request pipeline.

    Returns:
        The response produced by the downstream application.
    """
    pairs = parse_qsl(request.scope.get("query_string", b"").decode(), keep_blank_values=True)
    legacy = {LEGACY_QUERY_ALIASES[key]: value for key, value in pairs if key in LEGACY_QUERY_ALIASES}
    current = {key: value for key, value in pairs if key not in LEGACY_QUERY_ALIASES}
    request.scope["query_string"] = urlencode({**legacy, **current}).encode()
    return await call_next(request)


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(
    request: Request, exc: RequestValidationError
) -> JSONResponse:
    """Map FastAPI validation errors to the documented HTTP 400 response.

    Args:
        request: Incoming request, intentionally unused.
        exc: Validation error raised by FastAPI.

    Returns:
        JSONResponse: Sanitized 400 response with field-level details.
    """
    del request
    problems = []
    for error in exc.errors():
        location = ".".join(str(part) for part in error.get("loc", ()) if part != "query")
        problems.append(f"{location or 'parámetro'}: {error.get('msg', 'valor inválido')}")
    return JSONResponse(
        status_code=HTTP_BAD_REQUEST,
        content={"detail": "Parámetros inválidos: " + "; ".join(problems)},
    )


_original_openapi = app.openapi


def _remove_default_validation_response(schema: dict) -> None:
    """Remove FastAPI auto-generated 422 responses from every path operation."""
    for path_item in schema.get("paths", {}).values():
        for operation in path_item.values():
            if isinstance(operation, dict):
                operation.get("responses", {}).pop(OPENAPI_VALIDATION_ERROR_CODE, None)


def custom_openapi():
    """Return the cached OpenAPI schema without auto-generated 422 responses.

    Precondition: the FastAPI ``app`` and its routes must be configured before
    the first call; subsequent calls reuse the generated schema.

    Returns:
        dict[str, Any]: OpenAPI schema matching the documented 400 responses.

    Raises:
        FastAPIError: If schema generation fails for the configured routes.
    """
    if app.openapi_schema:
        return app.openapi_schema
    schema = _original_openapi()
    _remove_default_validation_response(schema)
    app.openapi_schema = schema
    return schema


app.openapi = custom_openapi


@app.get("/", include_in_schema=False)
async def root():
    """Redirect the hidden root route to the Swagger UI documentation.

    Returns:
        RedirectResponse: Redirect to ``/docs``.
    """
    return RedirectResponse(url="/docs")
