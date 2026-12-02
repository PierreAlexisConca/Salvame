"""Regression tests for naming, size, architecture, and repository purity."""

import ast
from pathlib import Path
import re

import pytest

from app.repositories.analytics_repository import AnalyticsRepository

ROOT = Path(__file__).resolve().parents[1]


def _python_sources() -> list[Path]:
    """Return every Python source file covered by the code-review criteria."""
    return [
        *sorted((ROOT / "app").rglob("*.py")),
        *sorted((ROOT / "scripts").glob("*.py")),
    ]


def _all_project_python_files() -> list[Path]:
    """Return application, script, and test Python source files."""
    return [*_python_sources(), *sorted((ROOT / "tests").glob("*.py"))]


def _parameter_count(node: ast.FunctionDef | ast.AsyncFunctionDef) -> int:
    """Count total declared parameters on a function AST node."""
    args = node.args
    return (
        len(args.posonlyargs)
        + len(args.args)
        + len(args.kwonlyargs)
        + (1 if args.vararg else 0)
        + (1 if args.kwarg else 0)
    )


@pytest.mark.unit
def test_python_files_use_snake_case_and_live_in_packages() -> None:
    """Python modules use snake_case and no Python scripts sit directly at root."""
    assert list(ROOT.glob("*.py")) == []
    invalid = [
        path.name
        for path in _all_project_python_files()
        if not re.fullmatch(r"[a-z_][a-z0-9_]*\.py", path.name)
    ]
    assert invalid == []


@pytest.mark.unit
def test_functions_stay_within_size_and_parameter_limits() -> None:
    """Every function across app, scripts, and tests stays <= 25 lines and <= 5 args."""
    long_functions: list[str] = []
    wide_functions: list[str] = []
    for path in _all_project_python_files():
        tree = ast.parse(path.read_text(encoding="utf-8"), str(path))
        relative = path.relative_to(ROOT).as_posix()
        for node in ast.walk(tree):
            if not isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
                continue
            if (node.end_lineno or node.lineno) - node.lineno + 1 > 25:
                long_functions.append(f"{relative}:{node.lineno}:{node.name}")
            if _parameter_count(node) > 5:
                wide_functions.append(f"{relative}:{node.lineno}:{node.name}")
    assert long_functions == []
    assert wide_functions == []


@pytest.mark.unit
def test_source_modules_avoid_excessive_size() -> None:
    """All app and script source files stay within 240 lines."""
    oversized = [
        f"{path.relative_to(ROOT).as_posix()}={len(path.read_text(encoding='utf-8').splitlines())}"
        for path in _python_sources()
        if len(path.read_text(encoding="utf-8").splitlines()) > 240
    ]
    assert oversized == []


@pytest.mark.unit
def test_repositories_contain_no_analytics_calculations() -> None:
    """Repositories do not embed MongoDB or SQL aggregate calculations."""
    forbidden_tokens = (
        '"$group"', '"$sum"', '"$avg"', '"$min"', '"$max"', '"$multiply"',
        '"$subtract"', '"$round"', '"$dateDiff"', "STDEV(", "AVG(", "GROUP BY",
    )
    violations = []
    for path in sorted((ROOT / "app" / "repositories").rglob("*.py")):
        content = path.read_text(encoding="utf-8")
        for token in forbidden_tokens:
            if token in content:
                violations.append(f"{path.relative_to(ROOT).as_posix()}:{token}")
    assert violations == []


@pytest.mark.unit
def test_repository_facade_exposes_english_identifiers_only() -> None:
    """AnalyticsRepository no longer exposes legacy Spanish method aliases."""
    spanish_aliases = (
        "aggregate_aplicaciones_por_periodo",
        "aggregate_agroquimicos_mas_utilizados_campo",
        "aggregate_eficiencia_aplicaciones",
        "aggregate_historial_campo",
    )
    for alias in spanish_aliases:
        assert not hasattr(AnalyticsRepository, alias)
