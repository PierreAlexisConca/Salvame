"""MongoDB field-compatibility definitions shared by analytics repositories."""

_FIELD_ACTIVE = {"$ifNull": ["$active", {"$ifNull": ["$status", True]}]}
_FIELD_CATEGORY = {"$ifNull": ["$category", "$category"]}
_FIELD_STOCK = {"$ifNull": ["$currentStock", "$stockActual"]}
_FIELD_MINIMUM_STOCK = {"$ifNull": ["$minimumStock", "$stockMinimo"]}
_FIELD_PRICE = {"$ifNull": ["$unitPrice", "$precioUnitario"]}
_FIELD_CODE = {"$ifNull": ["$code", "$codigo"]}
_FIELD_NAME = {"$ifNull": ["$name", "$nombre"]}
_FIELD_ORIGIN = {"$ifNull": ["$origin", "$origen"]}
_FIELD_CUSTOMER_NAME = {"$ifNull": ["$businessName", "$razonSocial"]}
_FIELD_CITY = {"$ifNull": ["$city", "$city"]}
_FIELD_COUNTRY = {"$ifNull": ["$country", "$country"]}
_FIELD_CUSTOMER_TYPE = {"$ifNull": ["$customerType", "$customerType"]}
