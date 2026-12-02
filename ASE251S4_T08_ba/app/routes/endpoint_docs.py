"""OpenAPI endpoint description strings kept line-wrapped for readability."""

PRODUCT_ENDPOINT_DOCS = {
    "summary_by_category": (
        "Agrupa los productos activos por categoría generando indicadores clave.\n"
        "Filtros opcionales: `category`, `origen`, `precioMin`, `precioMax`, `stockMin`, "
        "`stockMax`."
    ),
    "restock_alerts": (
        "Filtra productos cuyo `stockActual` es menor o igual a su `stockMinimo`.\n"
        "Calcula déficit, presupuesto estimado de reposición y nivel de riesgo."
    ),
    "highest_stock_value": (
        "Ordena productos activos por valor económico de inventario (Top 15) "
        "con participación porcentual y ranking."
    ),
    "by_origin": (
        "Agrupa productos activos por zona de procedencia con stock, valoración, "
        "precio medio y participación porcentual."
    ),
    "inventory_rotation": (
        "Calcula la rotación de los últimos 90 días cruzando MongoDB con movimientos "
        "registrados en SQL Server."
    ),
    "valued_movements": (
        "Valoriza entradas y salidas de almacén por producto y determina el estado de "
        "balance (`SUPERAVIT` o `DEFICIT`)."
    ),
}

CUSTOMER_ENDPOINT_DOCS = {
    "kpis": (
        "Genera indicadores clave sobre la cartera de clientes: totales, activos, "
        "inactivos, cobertura geográfica, tipos comerciales y tasa de actividad."
    ),
    "by_country": (
        "Agrupa clientes activos por país de origen ordenados de mayor a menor "
        "concentración geográfica."
    ),
    "by_type": (
        "Segmenta la cartera de clientes activos por clasificación comercial "
        "calculando su peso porcentual."
    ),
    "by_city": (
        "Agrupa clientes activos por ubicación geográfica (país y ciudad) con su "
        "participación porcentual."
    ),
    "top_potential": (
        "Cruza ficha maestra del cliente con historial transaccional para priorizar "
        "clientes por índice y segmento de potencial comercial."
    ),
    "average_spending": (
        "Segmenta la cartera de clientes en rangos de gasto (VIP, ALTO, MEDIO, BAJO) "
        "calculando promedios y participación."
    ),
}

AGROCHEMICAL_ENDPOINT_DOCS = {
    "manufacturer_ranking": (
        "Analiza la oferta por fabricante: total de productos, categorías manejadas, "
        "carencia promedio SENASA y dosis máxima promedio."
    ),
    "by_category": (
        "Analiza la composición del portafolio fitosanitario por categoría con dosis "
        "promedio por hectárea y días de carencia."
    ),
    "senasa_expiration": (
        "Identifica agroquímicos cuyo registro SENASA vence dentro de la ventana "
        "solicitada y clasifica la urgencia."
    ),
    "active_ingredients": (
        "Ranking de los principios activos con mayor presencia (Top 20), categorías "
        "cubiertas y proveedores."
    ),
    "waiting_periods": (
        "Compara tiempos mínimo, máximo y promedio de carencia fitosanitaria antes de "
        "cosecha por categoría."
    ),
    "dosage_by_type": (
        "Analiza dosis mínima, máxima y promedio por categoría con su unidad de medida "
        "(`kg/ha` o `L/ha`)."
    ),
    "applications_period": (
        "Consulta aplicaciones de agroquímicos en campo por período, estado y parcela "
        "desde SQL Server."
    ),
    "most_used_field": (
        "Ranking de agroquímicos aplicados en campo por frecuencia de uso, dosis "
        "promedio, hectáreas tratadas y costo acumulado."
    ),
    "efficiency": (
        "Analiza costo por hectárea y desviación estándar de dosificación por categoría "
        "fitosanitaria."
    ),
    "field_history": (
        "Historial de aplicaciones agrupado por campo o parcela para trazabilidad y "
        "cumplimiento regulatorio SENASA."
    ),
}

ORDER_ENDPOINT_DOCS = {
    "orders_by_customer": (
        "Consolida el historial de pedidos por cliente desde SQL Server: montos, "
        "ticket promedio, entregas, cancelaciones y tasa de cumplimiento."
    ),
}
