#!/bin/bash
# ================================================================
# deploy-monitoring.sh
# NOTA: Este script ya NO se ejecuta directamente.
# Su logica fue integrada en eva-despliegue/deploy.sh (pasos 6-9).
# Este archivo se conserva como referencia y respaldo.
#
# Los YAML de esta carpeta SI son necesarios: deploy.sh los usa.
# ================================================================
# AVSA - Despliegue de observabilidad y Kafka (RESPALDO)
#
# Componentes:
#   - kube-prometheus-stack (Prometheus + Grafana + Alertmanager
#     + kube-state-metrics + node-exporter)
#   - Strimzi operator + Kafka KRaft (1 broker)
#   - Topics: pedido-creado, movimiento-stock
#   - ServiceMonitors para backend y analitico
#   - PrometheusRule con alertas de CrashLoop y Kafka lag
#   - HPA para el analitico (escenario falla 2)
#
# Versiones:
#   kube-prometheus-stack : 61.9.0
#   Strimzi               : 0.42.0
#   Kafka                 : 3.7.0
#
# ESTRATEGIA RED BLOQUEADA (UDP 8472 AWS Academy):
#   Prometheus, Grafana, Strimzi y Kafka fijados al nodo
#   avsa-role=monitoring. Las apps se scrapeean por NodePort
#   usando additionalScrapeConfigs (no pod-to-pod cross-node).
#
# USO:
#   export GRAFANA_PASSWORD="TuPasswordSegura"
#   export IP_PRIVADA_BACKEND="172.31.X.X"
#   export IP_PRIVADA_ANALITICO="172.31.X.X"
#   export IP_PRIVADA_FRONTEND="172.31.X.X"
#   export IP_PRIVADA_MONITORING="172.31.X.X"
#   export IP_PUBLICA_MONITORING="X.X.X.X"
#   bash deploy-monitoring.sh
#
# PREREQUISITOS:
#   - K3s corriendo con 4 nodos Ready
#   - Nodo 4 etiquetado: kubectl label node NOMBRE avsa-role=monitoring
#   - App AVSA ya desplegada (namespace alexandraquispe-19 existe)
#   - Security Group abierto: 30090, 30300, 32092, 32093, 9100, 9308
# ================================================================

set -euo pipefail

# ================================================================
# CONFIGURACION - COMPLETAR ANTES DE EJECUTAR
# NUNCA pongas contrasenas aqui: usa variables de entorno
# ================================================================
GRAFANA_PASSWORD="${GRAFANA_PASSWORD:-}"
IP_PRIVADA_BACKEND="${IP_PRIVADA_BACKEND:-}"
IP_PRIVADA_ANALITICO="${IP_PRIVADA_ANALITICO:-}"
IP_PRIVADA_FRONTEND="${IP_PRIVADA_FRONTEND:-}"
IP_PRIVADA_MONITORING="${IP_PRIVADA_MONITORING:-}"
IP_PUBLICA_MONITORING="${IP_PUBLICA_MONITORING:-}"
# ================================================================

NAMESPACE="alexandraquispe-19"
NAMESPACE_MON="monitoring"
HELM_PROM_RELEASE="kube-prometheus-stack"
HELM_PROM_CHART="prometheus-community/kube-prometheus-stack"
HELM_PROM_VERSION="61.9.0"
STRIMZI_VERSION="0.42.0"
KAFKA_BOOTSTRAP_NODEPORT="32092"

# Directorio donde viven los YAML de este script
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# ----------------------------------------------------------------
# Funcion: imprimir encabezado de paso
# ----------------------------------------------------------------
step() {
  echo ""
  echo "===================================================================="
  echo "  $1"
  echo "===================================================================="
  echo ""
}

# ----------------------------------------------------------------
# Validar variables obligatorias
# ----------------------------------------------------------------
step "[VALIDACION] Verificando variables de entorno"

MISSING=0
for VAR in GRAFANA_PASSWORD IP_PRIVADA_BACKEND IP_PRIVADA_ANALITICO \
           IP_PRIVADA_FRONTEND IP_PRIVADA_MONITORING IP_PUBLICA_MONITORING; do
  if [[ -z "${!VAR}" ]]; then
    echo "  ERROR: La variable $VAR no esta definida."
    echo "         Exportala antes de ejecutar el script."
    MISSING=1
  fi
done

if [[ "$MISSING" -eq 1 ]]; then
  echo ""
  echo "  Ejemplo:"
  echo "    export GRAFANA_PASSWORD='MiPassword123'"
  echo "    export IP_PRIVADA_BACKEND='172.31.10.5'"
  echo "    export IP_PRIVADA_ANALITICO='172.31.10.6'"
  echo "    export IP_PRIVADA_FRONTEND='172.31.10.7'"
  echo "    export IP_PRIVADA_MONITORING='172.31.10.8'"
  echo "    export IP_PUBLICA_MONITORING='3.92.X.X'"
  exit 1
fi

echo "  OK - Todas las variables definidas"
echo "  Backend privado  : $IP_PRIVADA_BACKEND"
echo "  Analitico privado: $IP_PRIVADA_ANALITICO"
echo "  Frontend privado : $IP_PRIVADA_FRONTEND"
echo "  Monitoring priv  : $IP_PRIVADA_MONITORING"
echo "  Monitoring pub   : $IP_PUBLICA_MONITORING"

# ----------------------------------------------------------------
# Verificar nodos del cluster
# ----------------------------------------------------------------
step "[0/8] Verificando cluster Kubernetes"

NODES_READY=$(kubectl get nodes --no-headers | grep -c " Ready")
if [[ "$NODES_READY" -lt 3 ]]; then
  echo "  ERROR: Se necesitan al menos 3 nodos Ready. Hay $NODES_READY."
  exit 1
fi
echo "  OK - $NODES_READY nodos listos"
kubectl get nodes -o wide
echo ""

# Verificar que el nodo de monitoreo existe (si hay 4+ nodos)
if [[ "$NODES_READY" -ge 4 ]]; then
  MON_NODE=$(kubectl get nodes -l "avsa-role=monitoring" --no-headers 2>/dev/null | awk '{print $1}' | head -1)
  if [[ -z "$MON_NODE" ]]; then
    echo "  ADVERTENCIA: No hay nodo con avsa-role=monitoring."
    echo "  Etiqueta el 4to nodo con:"
    echo "    kubectl label node NOMBRE_DEL_NODO avsa-role=monitoring"
    echo ""
    echo "  Nodos disponibles:"
    kubectl get nodes --no-headers | awk '{print "    " $1}'
    echo ""
    echo "  Esperando 30s para que lo etiquetes. Presiona Ctrl+C para cancelar."
    sleep 30
    MON_NODE=$(kubectl get nodes -l "avsa-role=monitoring" --no-headers 2>/dev/null | awk '{print $1}' | head -1)
    if [[ -z "$MON_NODE" ]]; then
      echo "  ERROR: Sigue sin haber nodo monitoring. Abortando."
      exit 1
    fi
  fi
  echo "  OK - Nodo monitoring: $MON_NODE"
else
  echo "  ADVERTENCIA: Solo $NODES_READY nodos. Desplegando sin nodeSelector=monitoring."
  echo "               RAM puede ser insuficiente en t3.medium."
fi

# ----------------------------------------------------------------
# Verificar que el namespace de la app existe
# ----------------------------------------------------------------
if ! kubectl get namespace "$NAMESPACE" &>/dev/null; then
  echo "  ERROR: El namespace $NAMESPACE no existe."
  echo "         Ejecuta primero deploy.sh"
  exit 1
fi
echo ""
echo "  OK - Namespace $NAMESPACE existe"

# ----------------------------------------------------------------
# Paso 1: Instalar Helm si no existe
# ----------------------------------------------------------------
step "[1/8] Verificando Helm"

if ! command -v helm &>/dev/null; then
  echo "  Helm no encontrado. Instalando..."
  curl -fsSL https://raw.githubusercontent.com/helm/helm/main/scripts/get-helm-3 | bash
  echo "  OK - Helm instalado: $(helm version --short)"
else
  echo "  OK - Helm ya instalado: $(helm version --short)"
fi

# Agregar repositorios necesarios
echo "  Agregando repositorios Helm..."
helm repo add prometheus-community https://prometheus-community.github.io/helm-charts 2>/dev/null || true
helm repo add strimzi https://strimzi.io/charts/ 2>/dev/null || true
helm repo update
echo "  OK - Repositorios actualizados"

# ----------------------------------------------------------------
# Paso 2: Namespace monitoring
# ----------------------------------------------------------------
step "[2/8] Creando namespace $NAMESPACE_MON"

kubectl create namespace "$NAMESPACE_MON" --dry-run=client -o yaml | kubectl apply -f -
echo "  OK - Namespace $NAMESPACE_MON listo"

# ----------------------------------------------------------------
# Paso 3: Generar values-prometheus con IPs reales
# ----------------------------------------------------------------
step "[3/8] Preparando values de Prometheus con IPs reales"

VALUES_TEMPLATE="$SCRIPT_DIR/values-prometheus.yaml"
VALUES_TMP="/tmp/avsa-values-prometheus-rendered.yaml"

sed \
  -e "s|IP_PRIVADA_BACKEND|$IP_PRIVADA_BACKEND|g" \
  -e "s|IP_PRIVADA_ANALITICO|$IP_PRIVADA_ANALITICO|g" \
  -e "s|IP_PRIVADA_FRONTEND|$IP_PRIVADA_FRONTEND|g" \
  -e "s|IP_PRIVADA_MONITORING|$IP_PRIVADA_MONITORING|g" \
  "$VALUES_TEMPLATE" > "$VALUES_TMP"

echo "  OK - Values renderizados en $VALUES_TMP"

# ----------------------------------------------------------------
# Paso 4: Instalar/Actualizar kube-prometheus-stack
# ----------------------------------------------------------------
step "[4/8] Instalando kube-prometheus-stack v$HELM_PROM_VERSION"

helm upgrade --install "$HELM_PROM_RELEASE" "$HELM_PROM_CHART" \
  --namespace "$NAMESPACE_MON" \
  --version "$HELM_PROM_VERSION" \
  --values "$VALUES_TMP" \
  --set "grafana.adminPassword=${GRAFANA_PASSWORD}" \
  --timeout 10m \
  --wait

echo ""
echo "  OK - kube-prometheus-stack instalado"

# Esperar que Grafana este listo
echo "  Esperando Grafana..."
kubectl rollout status deployment/kube-prometheus-stack-grafana \
  -n "$NAMESPACE_MON" --timeout=300s
echo "  OK - Grafana listo"

# ----------------------------------------------------------------
# Paso 5: Instalar Strimzi operator
# ----------------------------------------------------------------
step "[5/8] Instalando Strimzi operator v$STRIMZI_VERSION"

helm upgrade --install strimzi-operator strimzi/strimzi-kafka-operator \
  --namespace "$NAMESPACE" \
  --version "$STRIMZI_VERSION" \
  --set "watchNamespaces={$NAMESPACE}" \
  --set "resources.requests.cpu=100m" \
  --set "resources.requests.memory=128Mi" \
  --set "resources.limits.cpu=300m" \
  --set "resources.limits.memory=256Mi" \
  --set "nodeSelector.avsa-role=monitoring" \
  --timeout 5m \
  --wait

echo "  OK - Strimzi operator instalado"

# Esperar CRDs de Strimzi
echo "  Esperando CRDs de Strimzi (Kafka, KafkaTopic)..."
for CRD in kafkas.kafka.strimzi.io kafkatopics.kafka.strimzi.io; do
  RETRIES=0
  until kubectl get crd "$CRD" &>/dev/null; do
    RETRIES=$((RETRIES + 1))
    if [[ "$RETRIES" -gt 30 ]]; then
      echo "  ERROR: CRD $CRD no aparecio en 60s"
      exit 1
    fi
    echo "  Esperando CRD $CRD... (intento $RETRIES/30)"
    sleep 2
  done
  echo "  OK - CRD $CRD disponible"
done

# ----------------------------------------------------------------
# Paso 6: Desplegar Kafka KRaft
# ----------------------------------------------------------------
step "[6/8] Desplegando Kafka KRaft (1 broker)"

kubectl apply -f "$SCRIPT_DIR/kafka.yaml"

echo "  Esperando Kafka cluster Ready (puede tardar 3-5 min)..."
# Esperar que el recurso Kafka exista antes de hacer wait
RETRIES=0
until kubectl get kafka avsa-kafka -n "$NAMESPACE" &>/dev/null; do
  RETRIES=$((RETRIES + 1))
  if [[ "$RETRIES" -gt 30 ]]; then
    echo "  ERROR: Recurso Kafka no creado en 60s"
    exit 1
  fi
  sleep 2
done

kubectl wait kafka/avsa-kafka \
  -n "$NAMESPACE" \
  --for=condition=Ready \
  --timeout=600s

echo "  OK - Kafka cluster listo"

# Crear topics
echo "  Creando topics..."
kubectl apply -f "$SCRIPT_DIR/kafka-topics.yaml"

RETRIES=0
for TOPIC in pedido-creado movimiento-stock; do
  RETRIES=0
  until kubectl get kafkatopic "$TOPIC" -n "$NAMESPACE" &>/dev/null; do
    RETRIES=$((RETRIES + 1))
    if [[ "$RETRIES" -gt 20 ]]; then
      echo "  ADVERTENCIA: Topic $TOPIC no creado en 40s, continuando..."
      break
    fi
    sleep 2
  done
  echo "  OK - Topic $TOPIC creado"
done

# Obtener bootstrap string para mostrar al usuario
KAFKA_BOOTSTRAP_INTERNAL="avsa-kafka-kafka-bootstrap.$NAMESPACE.svc.cluster.local:9092"
KAFKA_BOOTSTRAP_EXTERNAL="${IP_PRIVADA_MONITORING}:${KAFKA_BOOTSTRAP_NODEPORT}"
echo ""
echo "  Bootstrap interno (dentro del cluster) : $KAFKA_BOOTSTRAP_INTERNAL"
echo "  Bootstrap externo (NodePort)            : $KAFKA_BOOTSTRAP_EXTERNAL"

# ----------------------------------------------------------------
# Paso 7a: Inyectar KAFKA_BOOTSTRAP en los ConfigMaps de la app
# (mismo patron sed que deploy.sh usa para IP_PRIVADA_RDS)
# ----------------------------------------------------------------
step "[7a/8] Inyectando KAFKA_BOOTSTRAP en ConfigMaps de la app"

KAFKA_BOOTSTRAP_VALUE="${IP_PRIVADA_MONITORING}:${KAFKA_BOOTSTRAP_NODEPORT}"

DIR_BE="$HOME/ASE251S4_T08-be/eva-despliegue"
DIR_BA="$HOME/ASE251S4_T08_ba/eva-despliegue"

# Backend configmap
sed "s|KAFKA_BOOTSTRAP|${KAFKA_BOOTSTRAP_VALUE}|g" \
  "$DIR_BE/02-configmap.yml" | kubectl apply -f -
echo "  OK - ConfigMap backend actualizado con KAFKA_BOOTSTRAP=$KAFKA_BOOTSTRAP_VALUE"

# Analitico configmap (si tiene el placeholder)
if grep -q "KAFKA_BOOTSTRAP" "$DIR_BA/08-analitico-configmap.yml" 2>/dev/null; then
  sed "s|KAFKA_BOOTSTRAP|${KAFKA_BOOTSTRAP_VALUE}|g" \
    "$DIR_BA/08-analitico-configmap.yml" | kubectl apply -f -
  echo "  OK - ConfigMap analitico actualizado con KAFKA_BOOTSTRAP=$KAFKA_BOOTSTRAP_VALUE"
else
  echo "  INFO - ConfigMap analitico no tiene placeholder KAFKA_BOOTSTRAP (normal si no consume Kafka aun)"
fi

# Forzar rollout para que los pods lean el nuevo ConfigMap
kubectl rollout restart deployment/avsa-backend-19 -n "$NAMESPACE" 2>/dev/null || true
kubectl rollout restart deployment/avsa-analitico-19 -n "$NAMESPACE" 2>/dev/null || true
echo "  OK - Rollout restart solicitado"

# ----------------------------------------------------------------
# Paso 7: Aplicar ServiceMonitors, alertas y HPA
# ----------------------------------------------------------------
step "[7/8] Aplicando ServiceMonitors, alertas y HPA"

kubectl apply -f "$SCRIPT_DIR/servicemonitors.yaml"
echo "  OK - ServiceMonitors y PrometheusRule aplicados"

kubectl apply -f "$SCRIPT_DIR/hpa.yaml"
echo "  OK - HPA aplicado"

# Verificar que metrics-server esta disponible (necesario para HPA)
if ! kubectl get deployment metrics-server -n kube-system &>/dev/null; then
  echo "  ADVERTENCIA: metrics-server no encontrado en kube-system."
  echo "  El HPA no funcionara sin el. En k3s suele venir incluido."
  echo "  Verifica con: kubectl top nodes"
else
  echo "  OK - metrics-server disponible"
fi

# ----------------------------------------------------------------
# Paso 8: Ajustar probes del analitico (sin quitarlas)
# ----------------------------------------------------------------
step "[8/8] Ajustando probes del analitico con delays mayores"

# En lugar de quitar las probes (como hacia el deploy.sh original),
# las ajustamos para tolerar el arranque lento de FastAPI + conexiones DB
kubectl patch deployment avsa-analitico-19 \
  -n "$NAMESPACE" \
  --type=json \
  -p='[
    {
      "op": "replace",
      "path": "/spec/template/spec/containers/0/readinessProbe",
      "value": {
        "httpGet": {"path": "/health", "port": 8000},
        "initialDelaySeconds": 45,
        "periodSeconds": 15,
        "timeoutSeconds": 10,
        "failureThreshold": 5
      }
    },
    {
      "op": "replace",
      "path": "/spec/template/spec/containers/0/livenessProbe",
      "value": {
        "httpGet": {"path": "/health", "port": 8000},
        "initialDelaySeconds": 90,
        "periodSeconds": 20,
        "timeoutSeconds": 10,
        "failureThreshold": 6
      }
    }
  ]' 2>/dev/null && echo "  OK - Probes del analitico ajustadas" || \
  echo "  ADVERTENCIA: No se pudieron aplicar las probes (puede que el deployment no tenga probes previas - es normal en primera ejecucion)"

# ----------------------------------------------------------------
# Estado final
# ----------------------------------------------------------------
echo ""
echo "===================================================================="
echo "  DESPLIEGUE DE MONITOREO COMPLETADO"
echo "===================================================================="
echo ""
echo "  PODS EN MONITORING:"
kubectl get pods -n "$NAMESPACE_MON" -o wide
echo ""
echo "  PODS KAFKA EN $NAMESPACE:"
kubectl get pods -n "$NAMESPACE" -l strimzi.io/cluster=avsa-kafka -o wide
echo ""
echo "  SERVICIOS NODEPORT:"
kubectl get svc -n "$NAMESPACE_MON" | grep NodePort
echo ""
echo "  URLs DE ACCESO (via nodo monitoring):"
echo ""
echo "    Prometheus : http://$IP_PUBLICA_MONITORING:30090"
echo "    Grafana    : http://$IP_PUBLICA_MONITORING:30300"
echo "                 Usuario: admin"
echo "                 Password: la que definiste en GRAFANA_PASSWORD"
echo ""
echo "    Kafka bootstrap externo: $IP_PRIVADA_MONITORING:$KAFKA_BOOTSTRAP_NODEPORT"
echo ""
echo "  PUERTOS NUEVOS A ABRIR EN SECURITY GROUP (inbound):"
echo "    30090  TCP  - Prometheus (acceso publico)"
echo "    30300  TCP  - Grafana    (acceso publico)"
echo "    32092  TCP  - Kafka bootstrap NodePort"
echo "    32093  TCP  - Kafka broker NodePort"
echo "    9100   TCP  - node-exporter (solo entre nodos, misma VPC)"
echo "    9308   TCP  - Kafka exporter (solo entre nodos, misma VPC)"
echo ""
echo "  BOOTSTRAP KAFKA PARA TUS APPS:"
echo "    Interno: $KAFKA_BOOTSTRAP_INTERNAL"
echo "    Externo: $KAFKA_BOOTSTRAP_EXTERNAL"
echo ""
echo "  VERIFICACION:"
echo "    kubectl get pods -n monitoring"
echo "    kubectl get pods -n $NAMESPACE"
echo "    kubectl get kafka -n $NAMESPACE"
echo "    kubectl get kafkatopic -n $NAMESPACE"
echo "    kubectl get hpa -n $NAMESPACE"
echo ""
