# SQL Server Repository

Este paquete contiene la lógica de acceso a SQL Server para los **indicadores transversales** del backend analítico.

## Propósito

Los indicadores transversales combinan:
- **Datos maestros** de MongoDB (products, customers, agrochemicals)
- **Datos transaccionales** de SQL Server (customer_orders_s4, product_stock_movements)

## Indicadores que usan SQL Server

| # | Indicador | Tablas SQL Server | Descripción |
|---|-----------|-------------------|-------------|
| **12** | Rotación de inventario | `product_stock_movements` | Entradas/salidas en 90 días |
| **15** | Top clientes potenciales | `customer_orders_s4` | Historial de compras por cliente |
| **17** | Pedidos por cliente | `customer_orders_s4` | Consolidado de pedidos y cumplimiento |
| **18** | Movimientos valorados | `product_stock_movements` | Flujo económico del almacén |

## Arquitectura de Conexión

```
analytics_repository.py
    ↓ (import)
app.repositories.sqlserver
    ↓ (fetch_all)
sqlserver_repository.py
    ↓ (pyodbc)
SQL Server Database
```

## Configuración

Variables de entorno requeridas (`.env`):

```env
SQLSERVER_ENABLED=true
SQLSERVER_HOST=localhost
SQLSERVER_PORT=1433
SQLSERVER_DATABASE=avsa_db
SQLSERVER_USER=sa
SQLSERVER_PASSWORD=changeme
SQLSERVER_DRIVER=ODBC Driver 18 for SQL Server
SQLSERVER_TIMEOUT=5
SQLSERVER_ORDERS_TABLE=customer_orders_s4
SQLSERVER_MOVEMENTS_TABLE=product_stock_movements
```

## Requisitos

### Driver ODBC

El driver ODBC debe estar instalado en el sistema operativo:

**Windows:**
```powershell
# Descargar desde Microsoft:
# https://learn.microsoft.com/en-us/sql/connect/odbc/download-odbc-driver-for-sql-server
```

**Linux (Debian/Ubuntu):**
```bash
curl https://packages.microsoft.com/keys/microsoft.asc | sudo apt-key add -
curl https://packages.microsoft.com/config/ubuntu/$(lsb_release -rs)/prod.list | sudo tee /etc/apt/sources.list.d/mssql-release.list
sudo apt-get update
sudo ACCEPT_EULA=Y apt-get install -y msodbcsql18
```

**Docker:**
```dockerfile
RUN curl -sSL https://packages.microsoft.com/keys/microsoft.asc | gpg --dearmor -o /usr/share/keyrings/microsoft-prod.gpg \
    && curl -sSL https://packages.microsoft.com/config/debian/12/prod.list -o /etc/apt/sources.list.d/mssql-release.list \
    && apt-get update \
    && ACCEPT_EULA=Y apt-get install -y msodbcsql18
```

### Paquete Python

```bash
pip install pyodbc>=5.1.0
```

## Uso

```python
from app.repositories.sqlserver import fetch_all, SQLServerUnavailable

try:
    # Ejecutar consulta de lectura
    rows = await fetch_all(
        "SELECT * FROM customer_orders_s4 WHERE customer_id = ?",
        params=["customer_123"]
    )
    
    for row in rows:
        print(row["order_id"], row["total_amount"])
        
except SQLServerUnavailable as e:
    # SQL Server no disponible - usar fallback data
    logger.warning(f"SQL Server unavailable: {e}")
    rows = get_fallback_data()
```

## Manejo de Errores

### SQL Server Deshabilitado

Si `SQLSERVER_ENABLED=false`, todos los métodos lanzan `SQLServerUnavailable`.

### SQL Server No Accesible

Si el servidor no responde, el timeout está configurado en `SQLSERVER_TIMEOUT` segundos (default: 5).

### Fallback Automático

Los repositorios analíticos implementan fallback automático:
- Si SQL Server falla, registran advertencia
- Devuelven datos parciales desde MongoDB
- O arreglos vacíos cuando no hay datos; nunca datos de ejemplo

## Estructura de Tablas

### customer_orders_s4

```sql
CREATE TABLE customer_orders_s4 (
    order_id VARCHAR(50) PRIMARY KEY,
    customer_id VARCHAR(50) NOT NULL,
    order_date DATE NOT NULL,
    total_amount DECIMAL(10,2),
    status VARCHAR(20),
    active BIT DEFAULT 1
);
```

### product_stock_movements

```sql
CREATE TABLE product_stock_movements (
    movement_id VARCHAR(50) PRIMARY KEY,
    product_id VARCHAR(50) NOT NULL,
    movement_type VARCHAR(10) NOT NULL, -- 'IN' or 'OUT'
    quantity INT NOT NULL,
    total_value DECIMAL(10,2),
    movement_date DATE NOT NULL,
    active BIT DEFAULT 1
);
```

## Seguridad

### Conexión Segura

Por defecto, la conexión usa:
- `TrustServerCertificate=yes` (desarrollo)
- `Encrypt=no` (desarrollo)

Para **producción**, cambiar a:
```python
connection_string = (
    f"DRIVER={{{driver}}};"
    f"SERVER={host},{port};"
    f"DATABASE={database};"
    f"UID={user};"
    f"PWD={password};"
    "Encrypt=yes;"
    "TrustServerCertificate=no;"
)
```

### Credenciales

- **Nunca** versionar `.env` con credenciales reales
- Usar secretos seguros en producción (AWS Secrets Manager, Azure Key Vault, etc.)
- Rotar contraseñas periódicamente

## Testing

```bash
# Test de conexión
python -c "from app.repositories.sqlserver import is_sqlserver_available; print(is_sqlserver_available())"

# Test de consulta
pytest tests/test_repositories.py -k sqlserver -v
```

## Limitaciones

- Solo consultas de **lectura** (SELECT)
- Sin soporte para transacciones
- Sin pooling de conexiones (cada query abre/cierra conexión)
- Timeout máximo: 30 segundos

## Referencias

- [PyODBC Documentation](https://github.com/mkleehammer/pyodbc/wiki)
- [Microsoft ODBC Driver](https://learn.microsoft.com/en-us/sql/connect/odbc/)
- [SQL Server Connection Strings](https://www.connectionstrings.com/sql-server/)
