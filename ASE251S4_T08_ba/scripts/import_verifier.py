"""Verify that core application packages import cleanly."""

import importlib
from pathlib import Path
import sys
from typing import Sequence

PROJECT_ROOT = Path(__file__).resolve().parent.parent
CORE_MODULES = (
    "app.schemas.filter_schemas",
    "app.config.business_constants",
    "app.services.analytics.analytics_service",
)


def verify_core_imports(module_names: Sequence[str] = CORE_MODULES) -> bool:
    """Import every configured core module and report any import errors.

    Args:
        module_names: Dotted module paths to import.

    Returns:
        True when every module imported successfully, otherwise False.
    """
    if str(PROJECT_ROOT) not in sys.path:
        sys.path.insert(0, str(PROJECT_ROOT))
    print("\n" + "=" * 70 + "\nVERIFYING MODULE IMPORTS\n" + "=" * 70)
    all_imported = True
    for module_name in module_names:
        try:
            importlib.import_module(module_name)
            print(f"OK {module_name}")
        except ImportError as exc:
            print(f"FAIL {module_name}: {str(exc)[:100]}")
            all_imported = False
    return all_imported
