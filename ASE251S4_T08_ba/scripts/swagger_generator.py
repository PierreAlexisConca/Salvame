"""Script to generate static ``swagger.json`` from the FastAPI application."""

import json
import logging
from pathlib import Path
import sys

PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

logging.basicConfig(level=logging.INFO, format="%(levelname)s: %(message)s")
logger = logging.getLogger(__name__)


def _write_swagger_file(openapi_schema: dict, output_path: Path) -> None:
    """Write the OpenAPI schema as UTF-8 JSON.

    Args:
        openapi_schema: OpenAPI schema dictionary to serialize.
        output_path: Destination file for the generated document.

    Raises:
        OSError: If the destination cannot be created or written.
    """
    output_path.parent.mkdir(parents=True, exist_ok=True)
    with output_path.open("w", encoding="utf-8") as swagger_file:
        json.dump(openapi_schema, swagger_file, indent=2, ensure_ascii=False)


def _log_swagger_outcome(swagger_path: Path, openapi_schema: dict) -> None:
    """Log the generated document location and documented route count."""
    logger.info("Swagger JSON generated successfully at: %s", swagger_path)
    logger.info("Total endpoints: %s", len(openapi_schema.get("paths", {})))


def generate_swagger_json() -> Path:
    """Generate the static OpenAPI document for the analytics API.

    Returns:
        Path to the generated ``app/static/swagger.json`` file.

    Raises:
        ImportError: If the FastAPI application cannot be imported.
        OSError: If the generated document cannot be written.
    """
    from app.main import app

    openapi_schema = app.openapi()
    swagger_path = PROJECT_ROOT / "app" / "static" / "swagger.json"
    _write_swagger_file(openapi_schema, swagger_path)
    _log_swagger_outcome(swagger_path, openapi_schema)
    return swagger_path


if __name__ == "__main__":
    generate_swagger_json()
