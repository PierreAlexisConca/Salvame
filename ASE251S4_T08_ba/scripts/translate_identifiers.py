"""Translate Spanish identifiers to English across the codebase."""

from pathlib import Path
import re
from typing import Dict, List, Tuple

TRANSLATIONS: Dict[str, str] = {
    "aggregate_kpis_clientes": "aggregate_customer_kpis",
    "aggregate_resumen_clientes": "aggregate_customer_summary",
    "aggregate_clientes_por_tipo": "aggregate_customers_by_type",
    "aggregate_clientes_por_ciudad": "aggregate_customers_by_city",
    "aggregate_top_clientes_potencial": "aggregate_top_customers_by_potential",
    "aggregate_clientes_por_gasto_promedio": "aggregate_customers_by_spending",
    "aggregate_ranking_fabricantes_agroquimicos": "aggregate_agrochemical_manufacturer_ranking",
    "fecha_desde": "start_date",
    "fecha_hasta": "end_date",
    "estado": "status",
    "tipo_movimiento": "movement_type",
    "campo_nombre": "field_name",
    "categoria": "category",
    "ANIO_MIN": "MIN_YEAR",
    "ANIO_MAX": "MAX_YEAR",
    "validate_fecha_range": "validate_date_range",
    "validate_categoria": "validate_category",
    "normalize_fecha_vencimiento": "normalize_expiration_date",
    "fechaDesde": "startDate",
    "fechaHasta": "endDate",
    "anio": "year",
    "mes": "month",
    "totalClientes": "totalCustomers",
    "tipoCliente": "customerType",
    "pais": "country",
    "ciudad": "city",
}

APP_DIR = Path(__file__).parent.parent / "app"
TEST_DIR = Path(__file__).parent.parent / "tests"


class IdentifierTranslationError(RuntimeError):
    """Report a source file that cannot be read or written during translation."""


def _apply_translations(
    source_text: str, translations: Dict[str, str]
) -> Tuple[str, List[str]]:
    """Replace whole identifiers and describe each applied mapping."""
    original_text = source_text
    translated_text = source_text
    changes: List[str] = []
    for spanish, english in translations.items():
        pattern = r"\b" + re.escape(spanish) + r"\b"
        if re.search(pattern, translated_text):
            translated_text = re.sub(pattern, english, translated_text)
            count = len(re.findall(pattern, original_text))
            changes.append(f"  {spanish} -> {english} ({count} occurrences)")
    return translated_text, changes


def translate_file(file_path: Path, translations: Dict[str, str]) -> Tuple[int, List[str]]:
    """Translate Spanish identifiers in a single Python file.

    Args:
        file_path: Python source file to update in place.
        translations: Mapping from legacy identifiers to English identifiers.

    Returns:
        Tuple with the number of identifier types changed and their details.

    Raises:
        IdentifierTranslationError: If the file cannot be read or written.
    """
    try:
        source_text = file_path.read_text(encoding="utf-8")
        translated_text, changes = _apply_translations(source_text, translations)
        if translated_text != source_text:
            file_path.write_text(translated_text, encoding="utf-8")
            return len(changes), changes
        return 0, []
    except (OSError, UnicodeError) as translation_error:
        raise IdentifierTranslationError(
            f"No se pudo procesar {file_path}: {translation_error}"
        ) from translation_error


def _process_source_file(file_path: Path) -> int:
    """Translate one file and print a summary when changes occurred."""
    change_count, changes = translate_file(file_path, TRANSLATIONS)
    if change_count == 0:
        return 0
    print(f"\nOK {file_path.relative_to(Path.cwd())}")
    for change in changes:
        print(change)
    return change_count


def main() -> int:
    """Translate Spanish identifiers across Python files in ``app/`` and ``tests/``.

    Returns:
        Zero after processing all source files.
    """
    print("=" * 70 + "\nTRANSLATING SPANISH IDENTIFIERS TO ENGLISH\n" + "=" * 70)
    source_files = list(APP_DIR.rglob("*.py")) + list(TEST_DIR.rglob("*.py"))
    counts = [_process_source_file(file_path) for file_path in source_files]
    changed_files = sum(1 for count in counts if count > 0)
    print(f"\nSUMMARY: {sum(counts)} identifier types translated in {changed_files} files")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
