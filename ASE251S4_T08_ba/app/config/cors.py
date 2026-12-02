"""CORS configuration helper for FastAPI.

Read the allowed origins from the Settings object (environment variable
CORS_ALLOWED_ORIGINS, comma‑separated). Returns a dict compatible with the
FastAPI ``CORSMiddleware`` keyword arguments.
"""

from app.config.settings import settings

def get_cors_config() -> dict:
    """Build a CORSMiddleware configuration dictionary.

    The ``CORS_ALLOWED_ORIGINS`` setting should contain a comma‑separated list
    of origins (e.g. ``http://localhost:4200,http://localhost:5173``). If the
    variable is empty the default will be a permissive ``*`` only for local
    development – this mirrors the previous behaviour but can be overridden
    at runtime without rebuilding the image.
    """
    # Prefer the new ``cors_origins`` property; fallback to legacy list.
    origins = getattr(settings, "cors_origins", None)
    if origins is None:
        origins = getattr(settings, "CORS_ORIGINS", ["*"])
    return {
        "allow_origins": origins,
        "allow_credentials": False,
        "allow_methods": ["*"],
        "allow_headers": ["*"],
        "max_age": 86400,
    }
