"""Tests for the identifier-translation script's error contract."""

import pytest

from scripts.translate_identifiers import IdentifierTranslationError, translate_file


@pytest.mark.unit
def test_translate_file_reports_unreadable_source(tmp_path) -> None:
    """Unreadable sources raise contextual errors instead of silent success."""
    missing_source = tmp_path / "missing.py"

    with pytest.raises(IdentifierTranslationError, match="No se pudo procesar"):
        translate_file(missing_source, {"anio": "year"})
