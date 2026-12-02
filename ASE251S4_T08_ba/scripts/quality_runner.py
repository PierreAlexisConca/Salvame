#!/usr/bin/env python3
"""Orchestrate specialized quality verifiers and format the audit summary."""

from pathlib import Path
import sys
from typing import Dict

PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from scripts.hygiene_auditor import audit_source_hygiene
from scripts.import_verifier import verify_core_imports
from scripts.syntax_verifier import verify_python_syntax


def run_quality_audit() -> Dict[str, bool]:
    """Execute syntax, import, and hygiene audits across the codebase.

    Returns:
        Dictionary mapping each audit stage label to its pass/fail boolean.
    """
    syntax_passed, _ = verify_python_syntax()
    imports_passed = verify_core_imports()
    hygiene_passed = not any(audit_source_hygiene().values())
    return {
        "Syntax Verification": syntax_passed,
        "Import Verification": imports_passed,
        "Hygiene Audit": hygiene_passed,
    }


def format_audit_summary(audit_outcomes: Dict[str, bool]) -> int:
    """Print the formatted audit summary and return an exit code.

    Args:
        audit_outcomes: Mapping of audit stage titles to boolean pass states.

    Returns:
        Zero when all stages pass, otherwise one.
    """
    print("\n" + "=" * 70 + "\nSUMMARY\n" + "=" * 70)
    for stage_name, passed in audit_outcomes.items():
        print(f"{stage_name:.<50} {'PASSED' if passed else 'FAILED'}")
    return 0 if all(audit_outcomes.values()) else 1


def main() -> int:
    """Run all specialized quality audits and return a process exit code.

    Returns:
        Zero on full success, or one if any stage failed.
    """
    return format_audit_summary(run_quality_audit())


if __name__ == "__main__":
    raise SystemExit(main())
