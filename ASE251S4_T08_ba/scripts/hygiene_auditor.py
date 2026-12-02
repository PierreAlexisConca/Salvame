"""Audit source files for print calls, unresolved tags, and overly long lines."""

from pathlib import Path
from typing import Callable, Dict

PROJECT_ROOT = Path(__file__).resolve().parent.parent
MAX_LINE_LENGTH = 120

HYGIENE_RULES: Dict[str, Callable[[str], bool]] = {
    "print() statements": lambda line: "print(" in line and not line.strip().startswith("#"),
    "TODO comments": lambda line: "TODO" in line,
    "FIXME comments": lambda line: "FIXME" in line,
    "Long lines (>120)": lambda line: len(line) > MAX_LINE_LENGTH,
}


def _count_file_issues(python_file: Path) -> dict[str, int]:
    """Count hygiene rule hits within a single source file."""
    content = python_file.read_text(encoding="utf-8")
    return {
        rule_name: sum(1 for line in content.splitlines() if predicate(line))
        for rule_name, predicate in HYGIENE_RULES.items()
    }


def audit_source_hygiene(source_root: Path | None = None) -> dict[str, int]:
    """Scan Python modules under ``source_root`` and summarize hygiene counts.

    Args:
        source_root: Directory to audit; defaults to ``app/``.

    Returns:
        Dictionary mapping each hygiene rule name to its total violation count.
    """
    target_dir = source_root or (PROJECT_ROOT / "app")
    print("\n" + "=" * 70 + "\nAUDITING CODE HYGIENE\n" + "=" * 70)
    totals: dict[str, int] = {rule_name: 0 for rule_name in HYGIENE_RULES}
    for python_file in sorted(target_dir.rglob("*.py")):
        for rule_name, count in _count_file_issues(python_file).items():
            totals[rule_name] += count
    for rule_name, count in totals.items():
        print(f"{rule_name}: {count}")
    return totals
