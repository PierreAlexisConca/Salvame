"""Adapters mapping raw MongoDB documents into canonical service-row shapes."""

from typing import Any, Dict, Iterable, List

_PRODUCT_ALIASES: Dict[str, tuple[str, ...]] = {
    "codigo": ("code",),
    "nombre": ("name",),
    "category": ("categoria",),
    "origen": ("origin",),
    "stockActual": ("currentStock",),
    "stockMinimo": ("minimumStock",),
    "precioUnitario": ("unitPrice",),
}

_CUSTOMER_ALIASES: Dict[str, tuple[str, ...]] = {
    "codigo": ("code",),
    "cliente": ("businessName", "razonSocial"),
    "country": ("pais",),
    "city": ("ciudad",),
    "customerType": ("tipoCliente",),
}


def _first_value(document: Dict[str, Any], keys: tuple[str, ...], default: Any = None) -> Any:
    """Return the first non-null value available for the given field names."""
    for key in keys:
        if document.get(key) is not None:
            return document[key]
    return default


def _apply_aliases(document: Dict[str, Any], aliases: Dict[str, tuple[str, ...]]) -> Dict[str, Any]:
    """Copy a document and add canonical keys for its legacy field names."""
    row = dict(document)
    for target, sources in aliases.items():
        row[target] = _first_value(row, (target, *sources))
    return row


def product_row(document: Dict[str, Any]) -> Dict[str, Any]:
    """Adapt one raw product document to the canonical report-builder shape.
    
    Args:
        document: Raw MongoDB product document with potential field aliases.
    
    Returns:
        Normalized product dictionary with canonical field names.
    """
    row = _apply_aliases(document, _PRODUCT_ALIASES)
    row["id"] = _first_value(row, ("id",), default=str(document.get("_id", "")))
    return row


def product_rows(documents: Iterable[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Adapt a collection of raw product documents for service calculations.
    
    Args:
        documents: Iterable of raw MongoDB product documents.
    
    Returns:
        List of normalized product dictionaries.
    """
    return [product_row(document) for document in documents]


def customer_row(document: Dict[str, Any]) -> Dict[str, Any]:
    """Adapt one raw customer document to the canonical report-builder shape.
    
    Args:
        document: Raw MongoDB customer document with potential field aliases.
    
    Returns:
        Normalized customer dictionary with canonical field names.
    """
    row = _apply_aliases(document, _CUSTOMER_ALIASES)
    row["customerId"] = _first_value(row, ("customerId",), default=str(document.get("_id", "")))
    return row


def customer_rows(documents: Iterable[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Adapt a collection of raw customer documents for service calculations.
    
    Args:
        documents: Iterable of raw MongoDB customer documents.
    
    Returns:
        List of normalized customer dictionaries.
    """
    return [customer_row(document) for document in documents]


__all__ = ["customer_row", "customer_rows", "product_row", "product_rows"]
