"""Tests for the Conventional Commit validation helper."""

import pytest

from scripts.commit_message_validator import invalid_subjects, is_conventional


@pytest.mark.unit
@pytest.mark.parametrize(
    ("subject", "expected"),
    [
        ("fix(ba): restore compatible contracts", True),
        ("docs(ba): clarify docstrings", True),
        ("feat(api)!: replace endpoint", True),
        ("Initial commit", True),
        ("refactor(ba):architecture configuration", False),
        ("random message", False),
    ],
)
def test_is_conventional(subject: str, expected: bool) -> None:
    """Only scoped, breaking and initial commit forms are accepted."""
    assert is_conventional(subject) is expected


@pytest.mark.unit
def test_invalid_subjects_reports_only_new_violations() -> None:
    """The historical malformed subject is rejected when passed explicitly."""
    subjects = ["fix(ba): restore contracts", "refactor(ba):architecture configuration"]
    assert invalid_subjects(subjects) == ["refactor(ba):architecture configuration"]
