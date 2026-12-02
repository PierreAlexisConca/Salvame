"""Validate Conventional Commit subjects introduced after a baseline commit."""

from __future__ import annotations

import argparse
import re
import subprocess
import sys
from typing import Iterable, Sequence

COMMIT_PATTERN = re.compile(
    r"^(feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert)"
    r"(\([a-z0-9._/-]+\))?!?: .+$"
)
ALLOWED_HISTORICAL = {"Initial commit"}


def is_conventional(subject: str) -> bool:
    """Return whether one commit subject follows Conventional Commits.

    Args:
        subject: Single-line commit header subject.

    Returns:
        True when ``subject`` matches Conventional Commits or allowed baseline.
    """
    return subject in ALLOWED_HISTORICAL or bool(COMMIT_PATTERN.fullmatch(subject.strip()))


def commit_subjects(base: str) -> list[str]:
    """Read commit subjects in ``base..HEAD`` from the current repository.

    Args:
        base: Baseline git revision excluded from the range.

    Returns:
        List of non-empty commit subject lines.

    Raises:
        subprocess.CalledProcessError: If ``git log`` returns a non-zero exit code.
    """
    command = ["git", "log", f"{base}..HEAD", "--pretty=format:%s"]
    git_process = subprocess.run(command, capture_output=True, text=True)
    if git_process.returncode != 0:
        raise subprocess.CalledProcessError(
            git_process.returncode, command, git_process.stdout, git_process.stderr
        )
    return [line for line in git_process.stdout.splitlines() if line]


def invalid_subjects(subjects: Iterable[str]) -> list[str]:
    """Return commit subjects that violate the Conventional Commits policy.

    Args:
        subjects: Sequence of commit header strings.

    Returns:
        List of non-conforming commit subjects.
    """
    return [subject for subject in subjects if not is_conventional(subject)]


def main(argv: Sequence[str] | None = None) -> int:
    """Validate commit subjects after ``--base`` and report any violations.

    Args:
        argv: Optional CLI argument list.

    Returns:
        Zero when all inspected commits are valid, otherwise one.
    """
    parser = argparse.ArgumentParser(description="Validate new Conventional Commit subjects.")
    parser.add_argument("--base", required=True, help="Baseline revision excluded from the run.")
    parsed_args = parser.parse_args(argv)
    subjects = commit_subjects(parsed_args.base)
    invalid = invalid_subjects(subjects)
    if invalid:
        for subject in invalid:
            sys.stderr.write(f"INVALID_COMMIT_SUBJECT: {subject}\n")
        return 1
    sys.stdout.write(f"VALID_COMMIT_SUBJECTS {len(subjects)}\n")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
