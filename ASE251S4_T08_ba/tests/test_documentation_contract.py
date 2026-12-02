"""Regression tests for the documentation criteria of the code review."""

import ast
import inspect
from pathlib import Path

import pytest

from app.schemas.applications import AgrochemicalApplicationFilters, ApplicationByPeriodModel
from app.schemas.common import ApiResponseContainer
from app.services.analytics.metrics import get_unit_for_category
from scripts.swagger_generator import generate_swagger_json

ROOT = Path(__file__).resolve().parents[1]


def _python_sources() -> list[Path]:
    """Return every Python source file covered by the documentation criteria."""
    return [*sorted((ROOT / "app").rglob("*.py")), *sorted((ROOT / "scripts").glob("*.py"))]


def _missing_docstring_in_file(path: Path) -> list[str]:
    """Return missing docstrings in one Python source file."""
    tree = ast.parse(path.read_text(encoding="utf-8"), str(path))
    return [
        f"{path.name}:{node.lineno}:{node.name}"
        for node in ast.walk(tree)
        if isinstance(node, (ast.ClassDef, ast.FunctionDef, ast.AsyncFunctionDef))
        and not ast.get_docstring(node)
    ]


@pytest.mark.unit
def test_public_definitions_have_docstrings() -> None:
    """Every public class and callable documents its purpose."""
    undocumented: list[str] = []
    for path in _python_sources():
        undocumented.extend(_missing_docstring_in_file(path))
    assert undocumented == []


@pytest.mark.unit
def test_redundant_unit_comments_are_absent() -> None:
    """Unit constants no longer repeat their meaning in inline comments."""
    constants = (ROOT / "app/config/business_constants.py").read_text(encoding="utf-8")
    for redundant in ("# For fertilizers", "# For liquid agrochemicals", "# Peruvian Soles"):
        assert redundant not in constants


def _documentation_for(target: object) -> str:
    """Return the normalized docstring of one documented object."""
    return inspect.getdoc(target) or ""


def _key_docstrings() -> dict[str, str]:
    """Collect the docstrings checked by the documentation contract."""
    return {
        "swagger": _documentation_for(generate_swagger_json),
        "filters": _documentation_for(AgrochemicalApplicationFilters),
        "unit": _documentation_for(get_unit_for_category),
        "period": _documentation_for(ApplicationByPeriodModel),
        "envelope": _documentation_for(ApiResponseContainer),
    }


def _assert_function_sections(docstrings: dict[str, str]) -> None:
    """Verify Google sections on the documented entry-point functions."""
    assert "Returns:" in docstrings["swagger"]
    assert "Raises:" in docstrings["swagger"]
    assert "Args:" in docstrings["unit"]
    assert "Returns:" in docstrings["unit"]


def _assert_model_sections(docstrings: dict[str, str]) -> None:
    """Verify Google sections on the documented schema models."""
    assert "Attributes:" in docstrings["filters"]
    assert "Response schema" in docstrings["period"]
    assert "Attributes:" in docstrings["period"]
    assert (
        "Response envelope" in docstrings["envelope"]
        or "Standard response envelope" in docstrings["envelope"]
    )


@pytest.mark.unit
def test_key_docstrings_use_google_sections() -> None:
    """Public entry points document arguments, attributes, and return contracts."""
    docstrings = _key_docstrings()
    _assert_function_sections(docstrings)
    _assert_model_sections(docstrings)
