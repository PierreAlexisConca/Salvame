"""Compile every Python module under ``app`` to verify syntax integrity."""

from pathlib import Path
import py_compile
from typing import Tuple

PROJECT_ROOT = Path(__file__).resolve().parent.parent


def verify_python_syntax(source_root: Path | None = None) -> Tuple[bool, int]:
    """Compile Python files under ``source_root`` and report pass/fail status.

    Args:
        source_root: Directory to scan for Python modules; defaults to ``app/``.

    Returns:
        Tuple ``(all_passed, total_files_scanned)``.
    """
    target_dir = source_root or (PROJECT_ROOT / "app")
    files = sorted(target_dir.rglob("*.py"))
    failures = 0
    print("\n" + "=" * 70 + "\nVERIFYING PYTHON SYNTAX\n" + "=" * 70)
    for python_file in files:
        try:
            py_compile.compile(str(python_file), doraise=True)
        except py_compile.PyCompileError as error:
            failures += 1
            print(f"FAIL {python_file.relative_to(PROJECT_ROOT)}: {error}")
    print(f"\nResults: {len(files) - failures} passed, {failures} failed")
    return failures == 0, len(files)
