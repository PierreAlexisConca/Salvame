#!/bin/sh
# Inicializa el esquema transaccional de AVSA en SQL Server (solo la primera vez).
# El script 01-create-full-schema.sql es idempotente para tablas/índices, pero
# vuelve a insertar datos de prueba; por eso solo se ejecuta si avsa_db no existe.
set -e

SQLCMD="/opt/mssql-tools18/bin/sqlcmd"
HOST="${SQLSERVER_HOST:-sqlserver}"
USER="${SQLSERVER_USER:-sa}"
PASSWORD="${SQLSERVER_PASSWORD:-Avsa2026#}"
DATABASE="${SQLSERVER_DATABASE:-avsa_db}"

echo "Esperando a SQL Server en ${HOST}:1433..."
i=0
while [ "$i" -lt 60 ]; do
  if "$SQLCMD" -S "$HOST" -U "$USER" -P "$PASSWORD" -C -Q "SELECT 1" >/dev/null 2>&1; then
    break
  fi
  i=$((i + 1))
  sleep 2
done

DB_EXISTS=$("$SQLCMD" -S "$HOST" -U "$USER" -P "$PASSWORD" -C -h -1 -W \
  -Q "SET NOCOUNT ON; SELECT ISNULL(DB_ID('${DATABASE}'), 0);" \
  | tr -d '\r' | grep -E '^[0-9]+$' | head -n 1 || echo 0)

if [ "${DB_EXISTS:-0}" -eq 0 ]; then
  echo "Creando esquema en ${DATABASE}..."
  "$SQLCMD" -S "$HOST" -U "$USER" -P "$PASSWORD" -C -i /init.sql
  echo "Esquema ${DATABASE} inicializado."
else
  echo "La base ${DATABASE} ya existe; se omite la inicialización."
fi
