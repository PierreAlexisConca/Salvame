#!/bin/bash
# ================================================================
# AVSA -- Script de despliegue completo
# Evaluacion final: App + Kafka + Prometheus + Grafana
# ================================================================

set -euo pipefail

# Cargar variables generadas por setup-aws.sh si existen
if [[ -f "$HOME/.avsa-env" ]]; then
  set -a
  # shellcheck disable=SC1090
  source "$HOME/.avsa-env"
  set +a
fi

# ================================================================
# CONFIGURACION (autocompletada via ~/.avsa-env o variables de entorno)
# ================================================================
IP_PUBLICA_MONGODB="${IP_PUBLICA_MONGODB:-}"
IP_PRIVADA_RDS="${IP_PRIVADA_RDS:-}"
IP_PUBLICA_CONTROL="${IP_PUBLICA_CONTROL:-}"
IP_PUBLICA_BACKEND="${IP_PUBLICA_BACKEND:-}"
IP_PUBLICA_ANALITICO="${IP_PUBLICA_ANALITICO:-}"
IP_PUBLICA_MONITORING="${IP_PUBLICA_MONITORING:-}"
SQLSERVER_PASSWORD="${SQLSERVER_PASSWORD:-Avsa2026#}"
GRAFANA_PASSWORD="${GRAFANA_PASSWORD:-}"
# ================================================================

# -- Validar variables obligatorias ------------------------------
MISSING=0
for VAR in IP_PUBLICA_MONGODB IP_PRIVADA_RDS IP_PUBLICA_CONTROL \
           IP_PUBLICA_BACKEND IP_PUBLICA_ANALITICO \
           IP_PUBLICA_MONITORING SQLSERVER_PASSWORD GRAFANA_PASSWORD; do
  if [[ -z "${!VAR}" ]]; then
    echo "ERROR: La variable $VAR no esta definida (revisa ~/.avsa-env o exportala)."
    MISSING=1
  fi
done
if [[ "$MISSING" -eq 1 ]]; then
  exit 1
fi

# -- Rutas a los manifiestos de los 3 repos ----------------------
# Se resuelven relativas al script; se pueden sobrescribir por variable de entorno.
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="${PROJECT_ROOT:-$(cd "$SCRIPT_DIR/../.." && pwd)}"
DIR_BE="${DIR_BE:-$PROJECT_ROOT/ASE251S4_T08-be/eva-despliegue}"
DIR_FE="${DIR_FE:-$PROJECT_ROOT/ASE251S4_T08-fe/eva-despliegue}"
DIR_BA="${DIR_BA:-$PROJECT_ROOT/ASE251S4_T08_ba/deployment}"
DIR_MON="${DIR_MON:-$PROJECT_ROOT/ASE251S4_T08-be/eva-despliegue/monitoring}"

for DIR in "$DIR_BE" "$DIR_FE" "$DIR_BA" "$DIR_MON"; do
  if [[ ! -d "$DIR" ]]; then
    echo "ERROR: No se encontro el directorio de manifiestos: $DIR"
    exit 1
  fi
done

NAMESPACE="alexandraquispe-19"
NAMESPACE_MON="monitoring"
HELM_PROM_VERSION="61.9.0"
STRIMZI_VERSION="0.51.0"
KAFKA_BOOTSTRAP_NODEPORT="32092"

echo ""
echo "============================================================"
echo "   AVSA -- Despliegue Evaluacion Final"
echo "============================================================"
echo ""
echo "  MongoDB:    mongodb://$IP_PUBLICA_MONGODB:27017/"
echo "  SQL Server: $IP_PRIVADA_RDS:1433/avsa_db"
echo "  Frontend:   http://$IP_PUBLICA_CONTROL:30080"
echo "  Backend:    "
echo "  Analitico:  http://$IP_PUBLICA_ANALITICO:30008"
echo "  Prometheus: http://$IP_PUBLICA_MONITORING:30090"
echo "  Grafana:    http://$IP_PUBLICA_MONITORING:30300"
echo ""

# ================================================================
# PARTE 1: CLUSTER + BASES DE DATOS + APP
# ================================================================

# -- [0] Verificar cluster ---------------------------------------
echo "[0/9] Verificando cluster Kubernetes..."
NODES_READY=$(kubectl get nodes --no-headers | grep -c " Ready")
if [[ "$NODES_READY" -lt 3 ]]; then
  echo "ERROR: Se necesitan al menos 3 nodos Ready. Hay $NODES_READY."
  exit 1
fi
echo "  OK -- $NODES_READY nodos listos"
kubectl get nodes
echo ""

# -- Verificar etiquetas de nodos --------------------------------
echo "  Verificando etiquetas de nodos..."
for ROLE in frontend backend analitico; do
  COUNT=$(kubectl get nodes -l "avsa-role=$ROLE" --no-headers 2>/dev/null | wc -l)
  if [[ "$COUNT" -lt 1 ]]; then
    echo "ERROR: No hay ningun nodo con etiqueta avsa-role=$ROLE"
    echo "  Ejecuta: kubectl label node NOMBRE_NODO avsa-role=$ROLE"
    exit 1
  fi
  echo "  OK -- avsa-role=$ROLE -> $(kubectl get nodes -l avsa-role=$ROLE --no-headers | awk '{print $1}')"
done

MON_NODE=$(kubectl get nodes -l "avsa-role=monitoring" --no-headers 2>/dev/null | awk '{print $1}' | head -1)
if [[ -z "$MON_NODE" ]]; then
  echo "  ADVERTENCIA: No hay nodo con avsa-role=monitoring."
else
  echo "  OK -- avsa-role=monitoring -> $MON_NODE"
fi
echo ""

# -- [1] Namespace -----------------------------------------------
echo "[1/9] Creando namespace $NAMESPACE..."
kubectl apply -f "$DIR_BE/00-namespace.yml"
echo ""

# -- [2] Secrets y ConfigMaps ------------------------------------
echo "[2/9] Aplicando Secrets y ConfigMaps..."

IP_PRIVADA_BACKEND=$(kubectl get nodes -l avsa-role=backend \
  -o jsonpath='{.items[0].status.addresses[?(@.type=="InternalIP")].address}')
IP_PRIVADA_ANALITICO=$(kubectl get nodes -l avsa-role=analitico \
  -o jsonpath='{.items[0].status.addresses[?(@.type=="InternalIP")].address}')
IP_PRIVADA_FRONTEND=$(kubectl get nodes -l avsa-role=frontend \
  -o jsonpath='{.items[0].status.addresses[?(@.type=="InternalIP")].address}')
IP_PRIVADA_MONITORING=$(kubectl get nodes -l avsa-role=monitoring \
  -o jsonpath='{.items[0].status.addresses[?(@.type=="InternalIP")].address}' 2>/dev/null || echo "")

echo "  IPs privadas detectadas automaticamente:"
echo "  Backend:    $IP_PRIVADA_BACKEND"
echo "  Analitico:  $IP_PRIVADA_ANALITICO"
echo "  Frontend:   $IP_PRIVADA_FRONTEND"
echo "  Monitoring: ${IP_PRIVADA_MONITORING:-no detectada aun}"

KAFKA_BOOTSTRAP_VALUE="${IP_PRIVADA_MONITORING}:${KAFKA_BOOTSTRAP_NODEPORT}"

sed "s|mongodb://IP_PUBLICA_MONGODB:27017/db_avsa|mongodb://$IP_PUBLICA_MONGODB:27017/db_avsa|g" \
  "$DIR_BE/01-secret.yml" | kubectl apply -f -

sed \
  -e "s|IP_PRIVADA_RDS|$IP_PRIVADA_RDS|g" \
  -e "s|KAFKA_BOOTSTRAP_PLACEHOLDER|${KAFKA_BOOTSTRAP_VALUE}|g" \
  "$DIR_BE/02-configmap.yml" | kubectl apply -f -

sed "s|mongodb://IP_PUBLICA_MONGODB:27017/db_agrochemicals|mongodb://$IP_PUBLICA_MONGODB:27017/db_agrochemicals|g" \
  "$DIR_BA/07-analitico-secret.yml" | kubectl apply -f -

sed \
  -e "s|IP_PRIVADA_RDS|$IP_PRIVADA_RDS|g" \
  -e "s|KAFKA_BOOTSTRAP_PLACEHOLDER|${KAFKA_BOOTSTRAP_VALUE}|g" \
  "$DIR_BA/08-analitico-configmap.yml" | kubectl apply -f -

kubectl patch secret avsa-analitico-secret -n "$NAMESPACE" --type=merge \
  -p="{\"stringData\":{\"SQLSERVER_HOST\":\"$IP_PRIVADA_RDS\",\"SQLSERVER_PASSWORD\":\"$SQLSERVER_PASSWORD\"}}"

# El secreto del backend también necesita la contraseña real de SQL Server
kubectl patch secret avsa-backend-secret -n "$NAMESPACE" --type=merge \
  -p="{\"stringData\":{\"R2DBC_PASSWORD\":\"$SQLSERVER_PASSWORD\"}}"

echo ""

# -- [2.5] Inicializar SQL Server RDS y MongoDB ------------------
echo "[2.5/9] Verificando e inicializando SQL Server RDS y MongoDB..."

SQL_FILE="$DIR_BE/../01-create-full-schema.sql"
MONGO_SEED="$DIR_BE/../seed-mongodb-s4.js"

if [[ -f "$SQL_FILE" ]]; then
  DB_EXISTS=$(kubectl run mssql-check --rm --attach --restart=Never -n "$NAMESPACE" \
    --image=mcr.microsoft.com/mssql-tools -- \
    /opt/mssql-tools/bin/sqlcmd -S "$IP_PRIVADA_RDS,1433" -U sa -P "$SQLSERVER_PASSWORD" -C \
    -h -1 -W -Q "SET NOCOUNT ON; SELECT ISNULL(DB_ID('avsa_db'), 0);" 2>/dev/null \
    | tr -d '\r' | grep -E '^[0-9]+$' | head -n 1 || echo "0")

  if [[ "${DB_EXISTS:-0}" -eq 0 ]]; then
    echo "  Creando avsa_db y ejecutando 01-create-full-schema.sql en RDS..."
    kubectl create configmap sql-init-script \
      --from-file=init.sql="$SQL_FILE" \
      -n "$NAMESPACE" --dry-run=client -o yaml | kubectl apply -f -

    kubectl run mssql-init --rm --attach --restart=Never -n "$NAMESPACE" \
      --image=mcr.microsoft.com/mssql-tools \
      --overrides="{
        \"spec\": {
          \"containers\": [{
            \"name\": \"mssql-init\",
            \"image\": \"mcr.microsoft.com/mssql-tools\",
            \"command\": [\"/opt/mssql-tools/bin/sqlcmd\", \"-S\", \"$IP_PRIVADA_RDS,1433\", \"-U\", \"sa\", \"-P\", \"$SQLSERVER_PASSWORD\", \"-C\", \"-i\", \"/sql/init.sql\"],
            \"volumeMounts\": [{\"name\": \"sql\", \"mountPath\": \"/sql\"}]
          }],
          \"volumes\": [{\"name\": \"sql\", \"configMap\": {\"name\": \"sql-init-script\"}}]
        }
      }"

    kubectl delete configmap sql-init-script -n "$NAMESPACE" --ignore-not-found
    echo "  OK -- SQL Server inicializado"
  else
    echo "  OK -- Base de datos avsa_db ya existe en RDS (se omite creacion)"
  fi
else
  echo "  ADVERTENCIA: No se encontro $SQL_FILE"
fi

if [[ -f "$MONGO_SEED" ]]; then
  kubectl create configmap mongo-seed-script \
    --from-file=seed.js="$MONGO_SEED" \
    -n "$NAMESPACE" --dry-run=client -o yaml | kubectl apply -f -

  for MONGO_DB in db_avsa db_agrochemicals; do
    POD_SUFFIX="${MONGO_DB//_/-}"
    COL_COUNT=$(kubectl run "mongo-check-$POD_SUFFIX" --rm --attach --restart=Never -n "$NAMESPACE" \
      --image=mongo:7.0 -- \
      mongosh --quiet "mongodb://$IP_PUBLICA_MONGODB:27017/$MONGO_DB" \
      --eval "db.getCollectionNames().length" 2>/dev/null \
      | tr -d '\r' | grep -E '^[0-9]+$' | head -n 1 || echo "0")

    if [[ "${COL_COUNT:-0}" -eq 0 ]]; then
      echo "  Cargando seed-mongodb-s4.js en MongoDB ($MONGO_DB)..."
      kubectl run "mongo-init-$POD_SUFFIX" --rm --attach --restart=Never -n "$NAMESPACE" \
        --image=mongo:7.0 \
        --overrides="{
          \"spec\": {
            \"containers\": [{
              \"name\": \"mongo-init\",
              \"image\": \"mongo:7.0\",
              \"command\": [\"mongosh\", \"mongodb://$IP_PUBLICA_MONGODB:27017/$MONGO_DB\", \"/seed/seed.js\"],
              \"volumeMounts\": [{\"name\": \"seed\", \"mountPath\": \"/seed\"}]
            }],
            \"volumes\": [{\"name\": \"seed\", \"configMap\": {\"name\": \"mongo-seed-script\"}}]
          }
        }"
      echo "  OK -- MongoDB $MONGO_DB inicializado"
    else
      echo "  OK -- MongoDB $MONGO_DB ya tiene $COL_COUNT colecciones (se omite seed)"
    fi
  done

  kubectl delete configmap mongo-seed-script -n "$NAMESPACE" --ignore-not-found
else
  echo "  ADVERTENCIA: No se encontro $MONGO_SEED"
fi
echo ""

# -- [3] Backend Spring Boot -------------------------------------
echo "[3/9] Desplegando Backend Spring Boot..."

kubectl create configmap avsa-spring-config \
  --from-file=application.yml="$DIR_BE/../src/main/resources/application.yml" \
  -n "$NAMESPACE" --dry-run=client -o yaml | kubectl apply -f -

cat > /tmp/avsa-backend-deploy.yaml << BACKENDEOF
apiVersion: apps/v1
kind: Deployment
metadata:
  name: avsa-backend-19
  namespace: $NAMESPACE
  labels:
    app: avsa-backend-19
    component: backend-springboot
spec:
  replicas: 1
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxSurge: 1
      maxUnavailable: 1
  selector:
    matchLabels:
      app: avsa-backend-19
  template:
    metadata:
      labels:
        app: avsa-backend-19
        component: backend-springboot
    spec:
      nodeSelector:
        avsa-role: backend
      initContainers:
        - name: fix-config
          image: busybox
          command: ['sh', '-c', 'cp /config-src/application.yml /config-dst/application.yml && echo Config OK']
          volumeMounts:
            - name: config-src
              mountPath: /config-src
            - name: config-dst
              mountPath: /config-dst
      containers:
        - name: avsa-backend
          image: alexandraquispe/avsa-backend:latest
          imagePullPolicy: Always
          ports:
            - name: http
              containerPort: 8081
              protocol: TCP
          env:
            - name: SPRING_CONFIG_LOCATION
              value: "file:/config/application.yml"
          envFrom:
            - configMapRef:
                name: avsa-backend-configmap
            - secretRef:
                name: avsa-backend-secret
          volumeMounts:
            - name: config-dst
              mountPath: /config
          resources:
            requests:
              cpu: 250m
              memory: 512Mi
            limits:
              cpu: 1000m
              memory: 1024Mi
          readinessProbe:
            httpGet:
              path: /actuator/health
              port: 8081
            initialDelaySeconds: 60
            periodSeconds: 15
            timeoutSeconds: 10
            failureThreshold: 5
          livenessProbe:
            httpGet:
              path: /actuator/health
              port: 8081
            initialDelaySeconds: 120
            periodSeconds: 20
            timeoutSeconds: 10
            failureThreshold: 5
      volumes:
        - name: config-src
          configMap:
            name: avsa-spring-config
        - name: config-dst
          emptyDir: {}
BACKENDEOF

kubectl apply -f /tmp/avsa-backend-deploy.yaml
kubectl apply -f "$DIR_BE/04-backend-service.yml"
echo "  Esperando Backend (90s por la JVM)..."
kubectl rollout status deployment/avsa-backend-19 -n "$NAMESPACE" --timeout=240s
echo ""

# -- [4] Backend Analitico FastAPI -------------------------------
echo "[4/9] Desplegando Backend Analitico FastAPI..."
kubectl apply -f "$DIR_BA/09-analitico-deployment.yml"
kubectl apply -f "$DIR_BA/10-analitico-service.yml"

kubectl patch deployment avsa-analitico-19 -n "$NAMESPACE" --type=json \
  -p='[
    {"op":"replace","path":"/spec/template/spec/containers/0/readinessProbe",
     "value":{"httpGet":{"path":"/docs","port":8000},
              "initialDelaySeconds":45,"periodSeconds":15,
              "timeoutSeconds":10,"failureThreshold":5}},
    {"op":"replace","path":"/spec/template/spec/containers/0/livenessProbe",
     "value":{"httpGet":{"path":"/docs","port":8000},
              "initialDelaySeconds":90,"periodSeconds":20,
              "timeoutSeconds":10,"failureThreshold":6}}
  ]' 2>/dev/null || \
kubectl patch deployment avsa-analitico-19 -n "$NAMESPACE" --type=json \
  -p='[
    {"op":"add","path":"/spec/template/spec/containers/0/readinessProbe",
     "value":{"httpGet":{"path":"/docs","port":8000},
              "initialDelaySeconds":45,"periodSeconds":15,
              "timeoutSeconds":10,"failureThreshold":5}},
    {"op":"add","path":"/spec/template/spec/containers/0/livenessProbe",
     "value":{"httpGet":{"path":"/docs","port":8000},
              "initialDelaySeconds":90,"periodSeconds":20,
              "timeoutSeconds":10,"failureThreshold":6}}
  ]' 2>/dev/null || true

echo "  Esperando Analitico..."
kubectl rollout status deployment/avsa-analitico-19 -n "$NAMESPACE" --timeout=120s
echo ""

# -- [5] Frontend React ------------------------------------------
echo "[5/9] Desplegando Frontend React..."

# config.js mismo origen: el Nginx del pod resuelve /api, /v1/api y /api/v1/analytics
kubectl create configmap avsa-config-js \
  --from-literal=config.js="window.API_URL = '/'; window.ANALYTICS_URL = '/';" \
  -n "$NAMESPACE" --dry-run=client -o yaml | kubectl apply -f -

# Nginx con todas las rutas (analítica, /v1/api y /api)
kubectl apply -f "$DIR_FE/03-nginx-configmap.yml"

kubectl apply -f "$DIR_FE/01-frontend-deployment.yml"
kubectl apply -f "$DIR_FE/02-frontend-service.yml"
echo "  Esperando Frontend..."
kubectl rollout status deployment/avsa-frontend-19 -n "$NAMESPACE" --timeout=120s
echo ""

# ================================================================
# PARTE 2: MONITOREO (Prometheus + Grafana + Kafka)
# ================================================================

echo "============================================================"
echo "   PARTE 2: Observabilidad + Kafka"
echo "============================================================"
echo ""

# -- [6] Helm ----------------------------------------------------
echo "[6/9] Verificando Helm..."
if ! command -v helm &>/dev/null; then
  echo "  Helm no encontrado. Instalando..."
  curl -fsSL https://raw.githubusercontent.com/helm/helm/main/scripts/get-helm-3 | bash
fi
echo "  OK -- Helm $(helm version --short)"

helm repo add prometheus-community https://prometheus-community.github.io/helm-charts 2>/dev/null || true
helm repo add strimzi https://strimzi.io/charts/ 2>/dev/null || true
helm repo update
echo ""

# -- [7] kube-prometheus-stack -----------------------------------
echo "[7/9] Instalando kube-prometheus-stack v$HELM_PROM_VERSION..."

kubectl create namespace "$NAMESPACE_MON" --dry-run=client -o yaml | kubectl apply -f -

VALUES_TEMPLATE="$DIR_MON/values-prometheus.yaml"
VALUES_TMP="/tmp/avsa-values-prometheus-rendered.yaml"

sed \
  -e "s|IP_PRIVADA_BACKEND|$IP_PRIVADA_BACKEND|g" \
  -e "s|IP_PRIVADA_ANALITICO|$IP_PRIVADA_ANALITICO|g" \
  -e "s|IP_PRIVADA_FRONTEND|$IP_PRIVADA_FRONTEND|g" \
  -e "s|IP_PRIVADA_MONITORING|${IP_PRIVADA_MONITORING:-127.0.0.1}|g" \
  "$VALUES_TEMPLATE" > "$VALUES_TMP"

helm upgrade --install kube-prometheus-stack \
  prometheus-community/kube-prometheus-stack \
  --namespace "$NAMESPACE_MON" \
  --version "$HELM_PROM_VERSION" \
  --values "$VALUES_TMP" \
  --set "grafana.adminPassword=${GRAFANA_PASSWORD}" \
  --set "prometheus.prometheusSpec.resources.requests.memory=512Mi" \
  --set "prometheus.prometheusSpec.resources.limits.memory=1536Mi" \
  --timeout 10m \
  --wait

echo "  Esperando Grafana..."
kubectl rollout status deployment/kube-prometheus-stack-grafana \
  -n "$NAMESPACE_MON" --timeout=300s
echo "  OK -- kube-prometheus-stack listo"
echo ""

# -- [8] Strimzi + Kafka -----------------------------------------
echo "[8/9] Instalando Strimzi v$STRIMZI_VERSION + Kafka KRaft..."

helm upgrade --install strimzi-operator strimzi/strimzi-kafka-operator \
  --namespace "$NAMESPACE" \
  --version "$STRIMZI_VERSION" \
  --set "resources.requests.cpu=100m" \
  --set "resources.requests.memory=256Mi" \
  --set "resources.limits.cpu=300m" \
  --set "resources.limits.memory=512Mi" \
  --set "nodeSelector.avsa-role=monitoring" \
  --timeout 5m \
  --wait

echo "  Esperando CRDs de Strimzi..."
for CRD in kafkas.kafka.strimzi.io kafkatopics.kafka.strimzi.io; do
  RETRIES=0
  until kubectl get crd "$CRD" &>/dev/null; do
    RETRIES=$((RETRIES + 1))
    [[ "$RETRIES" -gt 30 ]] && echo "ERROR: CRD $CRD no aparecio en 60s" && exit 1
    sleep 2
  done
  echo "  OK -- CRD $CRD"
done

# kafka.yaml ya declara Kafka 4.1.1 (compatible con Strimzi 0.51.0 en KRaft),
# por lo que no se muta el manifiesto en tiempo de despliegue.
kubectl apply -f "$DIR_MON/kafka.yaml"

echo "  Esperando Kafka Ready (3-5 min)..."
RETRIES=0
until kubectl get kafka avsa-kafka -n "$NAMESPACE" &>/dev/null; do
  RETRIES=$((RETRIES + 1))
  [[ "$RETRIES" -gt 30 ]] && echo "ERROR: Recurso Kafka no creado en 60s" && exit 1
  sleep 2
done
kubectl wait kafka/avsa-kafka -n "$NAMESPACE" --for=condition=Ready --timeout=600s
echo "  OK -- Kafka listo"

kubectl apply -f "$DIR_MON/kafka-topics.yaml"
echo "  OK -- Topics pedido-creado y movimiento-stock creados"
echo ""

# -- [9] ServiceMonitors + Alertas + HPA -------------------------
echo "[9/9] Aplicando ServiceMonitors, alertas y HPA..."
kubectl apply -f "$DIR_MON/servicemonitors.yaml"
kubectl apply -f "$DIR_MON/hpa.yaml"

kubectl rollout restart deployment/avsa-backend-19 -n "$NAMESPACE"
kubectl rollout restart deployment/avsa-analitico-19 -n "$NAMESPACE"
echo "  OK -- Rollout restart solicitado (pods recargando configmap)"
echo ""

# ================================================================
# ESTADO FINAL
# ================================================================
echo "============================================================"
echo "   DESPLIEGUE COMPLETADO"
echo "============================================================"
echo ""
echo "  PODS DE LA APP:"
kubectl get pods -n "$NAMESPACE" -o wide
echo ""
echo "  PODS DE MONITOREO:"
kubectl get pods -n "$NAMESPACE_MON" -o wide
echo ""
echo "  KAFKA:"
kubectl get pods -n "$NAMESPACE" -l strimzi.io/cluster=avsa-kafka
echo ""
echo "  HPA:"
kubectl get hpa -n "$NAMESPACE"
echo ""
echo "  URLs DE ACCESO:"
echo ""
echo "  App:"
echo "    Frontend Web:     http://$IP_PUBLICA_CONTROL:30080"
echo "    Backend Swagger:  /swagger-ui.html"
echo "    Analitico Docs:   http://$IP_PUBLICA_ANALITICO:30008/docs"
echo ""
echo "  Observabilidad:"
echo "    Prometheus:       http://$IP_PUBLICA_MONITORING:30090"
echo "    Grafana:          http://$IP_PUBLICA_MONITORING:30300"
echo "                      Usuario: admin"
echo "                      Password: la que pusiste en GRAFANA_PASSWORD"
echo ""
echo "  Kafka bootstrap (interno): avsa-kafka-kafka-bootstrap.$NAMESPACE.svc.cluster.local:9092"
echo "  Kafka bootstrap (externo): ${IP_PRIVADA_MONITORING}:${KAFKA_BOOTSTRAP_NODEPORT}"
echo ""
