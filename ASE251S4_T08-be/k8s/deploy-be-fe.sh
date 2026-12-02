#!/bin/bash
set -e
cd "$(dirname "$0")"

# Los manifiestos de este directorio son plantillas. El script principal
# ../eva-despliegue/deploy.sh los sustituye automáticamente; si se ejecuta
# este script directamente hay que editar antes los secretos/configmaps.
PLACEHOLDERS='<PASSWORD_SQL_SERVER>|IP_PUBLICA_MONGODB|IP_PRIVADA_RDS|KAFKA_BOOTSTRAP_PLACEHOLDER'
if grep -REq "$PLACEHOLDERS" --include='*.yml' .; then
  echo "ERROR: hay placeholders sin reemplazar en $(pwd)."
  echo "  Opcion recomendada: ejecuta ../eva-despliegue/deploy.sh (sustituye todo)."
  echo "  Opcion manual: edita 01-secret.yml, 02-configmap.yml, 07-analitico-secret.yml y 08-analitico-configmap.yml."
  exit 1
fi

echo "Desplegando AVSA (Backend + Frontend + Analitico) en namespace alexandraquispe-19"
kubectl apply -f 00-namespace.yml
kubectl apply -f 01-secret.yml
kubectl apply -f 02-configmap.yml
kubectl apply -f 03-backend-deployment.yml
kubectl apply -f 04-backend-service.yml
kubectl apply -f 05-frontend-deployment.yml
kubectl apply -f 06-frontend-service.yml
kubectl apply -f 07-analitico-secret.yml
kubectl apply -f 08-analitico-configmap.yml
kubectl apply -f 09-analitico-deployment.yml
kubectl apply -f 10-analitico-service.yml
echo "Aplicado. Verificando..."
kubectl get all -n alexandraquispe-19
