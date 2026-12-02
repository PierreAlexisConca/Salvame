# MANUAL DE DESPLIEGUE — FASES 12 AL 18
# Orquestacion de contenedores: Kafka + Prometheus + Grafana + Fallas

> Continua desde la Fase 11 (despliegue base de la aplicacion).
> Prerequisito: deploy.sh ejecutado correctamente, 3 pods Running en alexandraquispe-19.

---

## FASE 12: Preparacion del 4.o nodo y despliegue de observabilidad

**Objetivo:** Instalar kube-prometheus-stack y Strimzi Kafka en un nodo dedicado
para que la observabilidad no compita con la app por RAM.

### 12.1 Etiquetado del nodo de monitoreo

```bash
# Listar los 4 nodos y sus nombres
kubectl get nodes -o wide

# Etiquetar el 4.o nodo (t3.large) como nodo de monitoreo
# Reemplaza NOMBRE_NODO_4 con el nombre real (ej: ip-172-31-10-50)
kubectl label node NOMBRE_NODO_4 avsa-role=monitoring

# Verificar
kubectl get nodes --show-labels | grep monitoring
```

### 12.2 Variables de entorno requeridas

| Variable | Descripcion | Ejemplo |
|---|---|---|
| `GRAFANA_PASSWORD` | Password del admin de Grafana | `Avsa2026#Mon` |
| `IP_PRIVADA_BACKEND` | IP privada de la EC2 backend | `172.31.10.5` |
| `IP_PRIVADA_ANALITICO` | IP privada de la EC2 analitico | `172.31.10.6` |
| `IP_PRIVADA_FRONTEND` | IP privada de la EC2 frontend/control | `172.31.10.7` |
| `IP_PRIVADA_MONITORING` | IP privada de la EC2 monitoreo | `172.31.10.8` |
| `IP_PUBLICA_MONITORING` | IP publica de la EC2 monitoreo | `3.92.X.X` |

Obtener IPs privadas:
```bash
# Desde cada EC2:
hostname -I | awk '{print $1}'

# O desde el control-plane (nodo maestro k3s):
kubectl get nodes -o jsonpath='{range .items[*]}{.metadata.name}{"\t"}{.status.addresses[?(@.type=="InternalIP")].address}{"\n"}{end}'
```

### 12.3 Ejecucion del script

```bash
# Exportar variables (nunca escribirlas directo en el script)
export GRAFANA_PASSWORD="TuPasswordSegura"
export IP_PRIVADA_BACKEND="172.31.X.X"
export IP_PRIVADA_ANALITICO="172.31.X.X"
export IP_PRIVADA_FRONTEND="172.31.X.X"
export IP_PRIVADA_MONITORING="172.31.X.X"
export IP_PUBLICA_MONITORING="X.X.X.X"

# Ejecutar desde el control-plane
bash ~/ASE251S4_T08-be/eva-despliegue/monitoring/deploy-monitoring.sh
```

Tiempo estimado: 8-12 minutos (Kafka tarda ~5 min en modo KRaft).

### 12.4 Verificacion

```bash
# Pods de monitoreo
kubectl get pods -n monitoring

# Kafka
kubectl get kafka -n alexandraquispe-19
kubectl get kafkatopic -n alexandraquispe-19

# HPA
kubectl get hpa -n alexandraquispe-19

# Endpoints
# Prometheus: http://IP_PUBLICA_MONITORING:30090
# Grafana:    http://IP_PUBLICA_MONITORING:30300  (admin / GRAFANA_PASSWORD)
```

### 12.5 Errores conocidos y solucion

| Error | Causa | Solucion |
|---|---|---|
| `Kafka not Ready after 600s` | Nodo sin recursos suficientes | Verificar RAM libre: `kubectl describe node NOMBRE_NODO_4` |
| `no nodes available to schedule pods` | Nodo monitoring sin etiqueta | `kubectl label node NOMBRE avsa-role=monitoring` |
| `helm: command not found` | Helm no instalado | El script lo instala; si falla: `curl https://raw.githubusercontent.com/helm/helm/main/scripts/get-helm-3 | bash` |
| `CRD not found: kafkas.kafka.strimzi.io` | Strimzi aun instalandose | Esperar 60s y volver a ejecutar el script (es idempotente) |

---

## FASE 13: Publicacion de imagenes con Kafka y Actuator

**Objetivo:** Construir y publicar las imagenes actualizadas que incluyen el
productor Kafka (Spring Boot) y el consumidor + /metrics (FastAPI).

### 13.1 Backend Spring Boot

```bash
# En tu maquina local, desde la raiz de ASE251S4_T08-be:
git add pom.xml \
        src/main/resources/application.yml \
        src/main/java/pe/edu/vallegrande/avsa/kafka/ \
        src/main/java/pe/edu/vallegrande/avsa/service/impl/CustomerOrderServiceImpl.java \
        src/main/java/pe/edu/vallegrande/avsa/service/impl/ProductStockMovementServiceImpl.java \
        dockerfile-alexandraquispe/Dockerfile

git commit -m "feat: Kafka producer + Prometheus metrics (Actuator /actuator/prometheus)"
git push origin main
# El workflow dockerhub-ci-alexandraquispe.yml se dispara automaticamente
```

Verificar que el workflow termino:
```
https://github.com/TU_USUARIO/ASE251S4_T08-be/actions
```

Forzar rollout en el cluster:
```bash
kubectl rollout restart deployment/avsa-backend-19 -n alexandraquispe-19
kubectl rollout status deployment/avsa-backend-19 -n alexandraquispe-19 --timeout=180s
```

Verificar que el endpoint Prometheus responde:
```bash
# Desde cualquier nodo del cluster (o con port-forward):
curl http://IP_PUBLICA_BACKEND:30019/actuator/prometheus | head -20
# Debe mostrar lineas con # HELP y # TYPE
```

### 13.2 Backend Analitico FastAPI

```bash
# Desde la raiz de ASE251S4_T08_ba:
git add requirements.txt app/main.py app/config/settings.py \
        app/kafka/ deployment/08-analitico-configmap.yml

git commit -m "feat: Kafka consumer + prometheus-fastapi-instrumentator /metrics"
git push origin main
# Verificar workflow en GitHub Actions
```

```bash
# En el cluster:
kubectl rollout restart deployment/avsa-analitico-19 -n alexandraquispe-19
kubectl rollout status deployment/avsa-analitico-19 -n alexandraquispe-19 --timeout=120s

# Verificar endpoint:
curl http://IP_PUBLICA_ANALITICO:30008/metrics | head -20
```

### 13.3 Importar dashboard Grafana

```
1. Abrir http://IP_PUBLICA_MONITORING:30300
2. Login: admin / GRAFANA_PASSWORD
3. Menu lateral: Dashboards -> Import
4. Click "Upload JSON file"
5. Seleccionar: eva-despliegue/monitoring/grafana-dashboard-avsa.json
6. Seleccionar datasource: Prometheus
7. Click Import
```

El dashboard "AVSA - Observabilidad Completa" aparece con refresh de 5s y
16 paneles organizados en 5 secciones.

### 13.4 Errores conocidos

| Error | Causa | Solucion |
|---|---|---|
| `/actuator/prometheus` retorna 404 | `micrometer-registry-prometheus` no incluido en la imagen | Verificar que el commit incluyo el pom.xml actualizado |
| `/metrics` retorna 404 en FastAPI | `prometheus-fastapi-instrumentator` no instalado | Verificar requirements.txt en la imagen: `kubectl exec -it POD -- pip list | grep prometheus` |
| Dashboard sin datos | Prometheus no scrapeando | Ver Prometheus -> Status -> Targets en http://IP_PUBLICA_MONITORING:30090/targets |

---

## FASE 14: Verificacion de Kafka

**Objetivo:** Confirmar que los topics existen, que el backend publica y
que el analitico consume.

### 14.1 Verificar topics

```bash
# Topics creados por Strimzi
kubectl get kafkatopic -n alexandraquispe-19
# Debe mostrar: pedido-creado y movimiento-stock, estado Ready

# Consumer groups activos
kubectl exec -it avsa-kafka-kafka-0 -n alexandraquispe-19 -- \
  bin/kafka-consumer-groups.sh \
  --bootstrap-server localhost:9092 \
  --list
# Debe mostrar: avsa-backend-group y avsa-analitico-group
```

### 14.2 Producir un mensaje de prueba

```bash
# Crear un pedido desde Swagger o curl para disparar el productor:
curl -X POST http://IP_PUBLICA_BACKEND:30019/api/v1/orders \
  -H "Content-Type: application/json" \
  -d '{"customerId":"ID_VALIDO","estimatedDeliveryDate":"2026-12-31","details":[...]}'

# Ver logs del backend: debe aparecer "Publicado topic=pedido-creado"
kubectl logs -f deployment/avsa-backend-19 -n alexandraquispe-19 | grep -i kafka
```

### 14.3 Verificar consumo en el analitico

```bash
# Logs del analitico: debe aparecer "Kafka [pedido-creado] order=..."
kubectl logs -f deployment/avsa-analitico-19 -n alexandraquispe-19 | grep -i kafka
```

### 14.4 Verificar lag en Grafana

En el dashboard AVSA, panel "Kafka: consumer lag":
- Valor debe estar en 0 cuando el consumidor esta al dia
- Si aparece > 0 es normal durante unos segundos mientras se procesa

### 14.5 Errores conocidos

| Error | Causa | Solucion |
|---|---|---|
| `Connection refused` al producir | `KAFKA_BOOTSTRAP` con IP incorrecta | `kubectl describe configmap avsa-backend-configmap -n alexandraquispe-19` |
| Consumer group no aparece | Pod analitico no conecto a Kafka aun | Esperar 30s, ver logs del analitico |
| Topic en estado `NotReady` | Strimzi operator aun procesando | `kubectl describe kafkatopic pedido-creado -n alexandraquispe-19` |

---

## FASE 15: Falla 1 — OOMKilled (exit code 137)

**Hipotesis:** Si el limite de memoria del contenedor es menor que el
heap JVM que la aplicacion requiere bajo carga, Kubernetes mata el pod
con OOMKilled (exit code 137) y lo reinicia automaticamente.

### 15.1 Preparacion: reducir el limite para provocar la falla

```bash
# Guardar el deployment original
kubectl get deployment avsa-backend-19 -n alexandraquispe-19 -o yaml \
  > /tmp/avsa-backend-original.yaml

# Bajar el limite de memoria a 200Mi (el JVM con MaxRAMPercentage=75% intentara
# usar 150Mi de heap, pero la JVM base ya usa ~200Mi con Spring Boot)
kubectl patch deployment avsa-backend-19 -n alexandraquispe-19 \
  --type=json \
  -p='[{"op":"replace","path":"/spec/template/spec/containers/0/resources/limits/memory","value":"200Mi"}]'

# Esperar que el nuevo pod arranque
kubectl rollout status deployment/avsa-backend-19 -n alexandraquispe-19 --timeout=120s
```

### 15.2 Provocar la falla

```bash
# Enviar carga HTTP concurrente para aumentar el heap de la JVM
# Requiere 'ab' (Apache Benchmark): sudo apt install apache2-utils
ab -n 2000 -c 50 http://IP_PUBLICA_BACKEND:30019/actuator/health

# Alternativa con curl en bucle (si no tienes ab):
for i in $(seq 1 500); do
  curl -s http://IP_PUBLICA_BACKEND:30019/api/v1/orders > /dev/null &
done
wait
```

### 15.3 Que hace Kubernetes

1. El proceso Java supera el limit de memoria del cgroup (200Mi).
2. El kernel Linux envia SIGKILL al proceso (OOM Killer).
3. El contenedor termina con exit code 137.
4. El kubelet detecta el fallo y reinicia el contenedor (política `restartPolicy: Always`).
5. Si falla 3 veces en 10 minutos, entra en `CrashLoopBackOff`.

### 15.4 Que ver en Grafana (panel por panel)

**Antes de la falla:**
- RAM por pod -> avsa-backend sube gradualmente con la carga
- Reinicios en la ultima hora -> valor 0

**Durante la falla:**
- RAM por pod -> llega al limite (200Mi) y desaparece abruptamente (pod muerto)
- CPU por pod -> spike seguido de caida a 0

**Despues del reinicio automatico:**
- Razon del ultimo reinicio -> aparece `OOMKilled` en el panel 9
- Reinicios en la ultima hora -> sube a 1, 2, 3...
- La alerta `PodCrashLoopBackOff` se dispara si reinicia >3 veces en 5 min

### 15.5 Comandos de diagnostico

```bash
# Ver estado del pod con la razon de terminacion
kubectl describe pod -l app=avsa-backend-19 -n alexandraquispe-19 | grep -A5 "Last State"
# Debe mostrar: Reason: OOMKilled, Exit Code: 137

# Ver events del namespace
kubectl get events -n alexandraquispe-19 --sort-by='.lastTimestamp' | tail -10
# Debe mostrar: OOMKilling

# Ver reinicios
kubectl get pod -l app=avsa-backend-19 -n alexandraquispe-19
# Columna RESTARTS debe ser > 0

# Logs del pod anterior (antes del crash)
kubectl logs deployment/avsa-backend-19 -n alexandraquispe-19 --previous
```

### 15.6 Solucion aplicada

```bash
# Restaurar limits correctos con MaxRAMPercentage=75% sobre 1024Mi
# El heap maximo sera 1024 * 0.75 = 768Mi, suficiente para Spring Boot bajo carga
kubectl patch deployment avsa-backend-19 -n alexandraquispe-19 \
  --type=json \
  -p='[
    {"op":"replace","path":"/spec/template/spec/containers/0/resources/requests/memory","value":"512Mi"},
    {"op":"replace","path":"/spec/template/spec/containers/0/resources/limits/memory","value":"1024Mi"}
  ]'

kubectl rollout status deployment/avsa-backend-19 -n alexandraquispe-19 --timeout=180s
```

YAML equivalente para aplicar con kubectl apply (guarda como `fix-oom.yaml`):

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: avsa-backend-19
  namespace: alexandraquispe-19
spec:
  template:
    spec:
      containers:
        - name: avsa-backend
          resources:
            requests:
              cpu: 250m
              memory: 512Mi
            limits:
              cpu: 1000m
              memory: 1024Mi
```

### 15.7 Como prevenirlo

- Siempre usar `-XX:+UseContainerSupport` y `-XX:MaxRAMPercentage=75.0` en el ENTRYPOINT (ya incluido en el Dockerfile actualizado).
- Definir `requests` = 50% del `limit` para que el scheduler tenga margen.
- Monitorear el panel "JVM: heap usado vs max" en Grafana; si el heap usado supera el 80% del max de forma sostenida, aumentar el limit.
- Regla practica para Spring Boot WebFlux: limit minimo = 512Mi para pruebas, 1024Mi para produccion ligera.

---

## FASE 16: Falla 2 — Lag en Kafka con HPA

**Hipotesis:** Si el productor envia mensajes mas rapido de lo que el consumidor
los procesa, el consumer lag aumenta. El HPA detecta el aumento de CPU en el
consumidor y escala las replicas hasta igualar las particiones (3).

### 16.1 Preparacion: verificar que el HPA esta activo

```bash
kubectl get hpa avsa-analitico-hpa -n alexandraquispe-19
# Debe mostrar: MINPODS=1, MAXPODS=3, TARGETS=<x>%/60%

# Si TARGETS muestra <unknown>, metrics-server no esta listo
kubectl top pods -n alexandraquispe-19
```

### 16.2 Provocar el lag

```bash
# Usar kafka-producer-perf-test desde el pod de Kafka
# Envia 50.000 mensajes de 1KB al topic pedido-creado a 500 msg/s
kubectl exec -it avsa-kafka-kafka-0 -n alexandraquispe-19 -- \
  bin/kafka-producer-perf-test.sh \
  --topic pedido-creado \
  --num-records 50000 \
  --record-size 1024 \
  --throughput 500 \
  --producer-props bootstrap.servers=localhost:9092
```

Mientras se ejecuta, en otra terminal monitorear el lag:

```bash
watch -n2 kubectl exec avsa-kafka-kafka-0 -n alexandraquispe-19 -- \
  bin/kafka-consumer-groups.sh \
  --bootstrap-server localhost:9092 \
  --describe \
  --group avsa-analitico-group
```

### 16.3 Que hace Kubernetes

1. El consumidor procesa mensajes, su CPU sube por encima del 60% del limit.
2. El HPA detecta el promedio de CPU > 60% tras `stabilizationWindowSeconds: 30`.
3. El HPA crea una replica adicional (1 -> 2 pods).
4. Kafka reasigna particiones: cada replica procesa 1 de las 3 particiones.
5. Si la CPU sigue alta, escala a 3 replicas (1 particion por replica).
6. El lag empieza a bajar porque ahora hay 3 consumidores en paralelo.
7. Cuando el lag baja y la CPU cae, el HPA espera 300s antes de reducir replicas.

### 16.4 Que ver en Grafana

**Antes (1 replica):**
- CPU por pod -> avsa-analitico-19-XXXX sube al 60-80%
- Consumer lag -> sube rapidamente (100, 500, 1000+)
- La alerta `KafkaConsumerLagHigh` se dispara (lag > 100 por 3 minutos)

**Durante el escalamiento:**
- Replicas activas -> `kubectl get hpa` muestra REPLICAS subiendo de 1 a 2 a 3
- CPU por pod -> se distribuye entre las 3 replicas, cada una baja a ~25-30%
- Consumer lag -> empieza a bajar

**Despues (lag = 0):**
- Consumer lag -> vuelve a 0
- HPA empieza cuenta regresiva de 300s para scale-down
- Replicas vuelven a 1 tras ~5 minutos sin carga

### 16.5 Comandos de diagnostico

```bash
# Estado del HPA en tiempo real
kubectl get hpa avsa-analitico-hpa -n alexandraquispe-19 -w

# Ver replicas del deployment
kubectl get deployment avsa-analitico-19 -n alexandraquispe-19 -w

# Lag por particion
kubectl exec avsa-kafka-kafka-0 -n alexandraquispe-19 -- \
  bin/kafka-consumer-groups.sh \
  --bootstrap-server localhost:9092 \
  --describe \
  --group avsa-analitico-group

# Eventos del HPA
kubectl describe hpa avsa-analitico-hpa -n alexandraquispe-19 | grep -A20 Events
```

### 16.6 Solucion: HPA ya es la solucion

El HPA es en si mismo el mecanismo de recuperacion. Para el video, mostrar
el ciclo completo: falla -> deteccion -> escalamiento -> recuperacion.

Si el escalamiento no funciona (replicas siguen en 1), verificar:

```bash
# 1. metrics-server responde
kubectl top pods -n alexandraquispe-19

# 2. Los resources del deployment tienen requests definidos (obligatorio para HPA)
kubectl describe deployment avsa-analitico-19 -n alexandraquispe-19 | grep -A6 Requests

# 3. El HPA no esta en estado Unknown
kubectl describe hpa avsa-analitico-hpa -n alexandraquispe-19
```

Si `cpu: <unknown>`, el problema es que el Deployment no tiene `resources.requests.cpu`.
Aplicar:

```bash
kubectl patch deployment avsa-analitico-19 -n alexandraquispe-19 \
  --type=json \
  -p='[{"op":"replace","path":"/spec/template/spec/containers/0/resources/requests/cpu","value":"150m"}]'
```

### 16.7 Como prevenirlo

- Siempre definir `resources.requests` en todos los deployments (el HPA lo requiere).
- El numero de particiones del topic (3) debe ser mayor o igual a `maxReplicas` del HPA.
- Usar `stabilizationWindowSeconds: 300` en scale-down para evitar flapping.
- En produccion, considerar aumentar particiones antes de aumentar `maxReplicas`.

---

## FASE 17: Extra — Caida de MongoDB y recuperacion

**Hipotesis:** Si MongoDB se detiene, las operaciones que leen/escriben en
MongoDB fallan con error de conexion. Las que solo usan SQL Server siguen funcionando.

### 17.1 Provocar la caida

```bash
# En la EC2 que tiene MongoDB (via SSH):
ssh -i clave.pem ubuntu@IP_PUBLICA_MONGODB

# Dentro de la EC2 MongoDB:
docker stop mongo-avsa
# O si el contenedor tiene otro nombre:
docker ps | grep mongo
docker stop NOMBRE_CONTENEDOR
```

### 17.2 Que hace Kubernetes

Kubernetes no puede detectar ni recuperar una caida de un servicio externo
(MongoDB no esta en el cluster). Los pods siguen Running, pero las peticiones
que necesitan MongoDB retornan errores HTTP 500.

```bash
# Probar: listar agrochemicals (usa MongoDB)
curl http://IP_PUBLICA_BACKEND:30019/api/v1/agrochemicals
# Responde: 500 Internal Server Error

# Probar: listar ordenes (usa SQL Server, sigue funcionando)
curl http://IP_PUBLICA_BACKEND:30019/api/v1/orders
# Responde: 200 OK
```

### 17.3 Diagnostico

```bash
# Logs del backend: aparecen errores de conexion a MongoDB
kubectl logs deployment/avsa-backend-19 -n alexandraquispe-19 | grep -i "mongo\|connection"

# Health check del Actuator: MongoDB aparece DOWN
curl http://IP_PUBLICA_BACKEND:30019/actuator/health
# Muestra: "mongo": {"status": "DOWN"}
```

En Grafana:
- Panel "Estado Ready por contenedor" -> el pod sigue verde (Kubernetes no sabe que MongoDB esta caido)
- Panel "HTTP req/s" -> las peticiones con error 500 aparecen en rojo

### 17.4 Recuperacion

```bash
# En la EC2 MongoDB:
docker start mongo-avsa

# Verificar que MongoDB esta respondiendo:
docker exec mongo-avsa mongosh --eval "db.adminCommand('ping')"

# En el cluster, verificar que el health vuelve a UP:
curl http://IP_PUBLICA_BACKEND:30019/actuator/health | grep -i mongo
```

---

## FASE 18: Puertos, URLs de verificacion y guion del video

### 18.1 URLs de verificacion completas

| Servicio | URL | Credenciales |
|---|---|---|
| Frontend React | `http://IP_PUBLICA_FRONTEND:30080` | — |
| Backend Swagger | `http://IP_PUBLICA_BACKEND:30019/swagger-ui.html` | — |
| Backend Health | `http://IP_PUBLICA_BACKEND:30019/actuator/health` | — |
| Backend Prometheus | `http://IP_PUBLICA_BACKEND:30019/actuator/prometheus` | — |
| Analitico Docs | `http://IP_PUBLICA_ANALITICO:30008/docs` | — |
| Analitico Health | `http://IP_PUBLICA_ANALITICO:30008/health` | — |
| Analitico Metrics | `http://IP_PUBLICA_ANALITICO:30008/metrics` | — |
| Prometheus UI | `http://IP_PUBLICA_MONITORING:30090` | — |
| Grafana UI | `http://IP_PUBLICA_MONITORING:30300` | admin / GRAFANA_PASSWORD |

### 18.2 Puertos en el Security Group de AWS

**Reglas de entrada (inbound) a agregar:**

| Puerto | Protocolo | Origen | Para que sirve | Cuando abrirlo |
|---|---|---|---|---|
| 30090 | TCP | 0.0.0.0/0 | Prometheus UI | Durante la demo |
| 30300 | TCP | 0.0.0.0/0 | Grafana UI | Durante la demo |
| 32092 | TCP | VPC CIDR (172.31.0.0/16) | Kafka bootstrap NodePort | Permanente (solo intra-VPC) |
| 32093 | TCP | VPC CIDR | Kafka broker NodePort | Permanente (solo intra-VPC) |
| 9100 | TCP | VPC CIDR | node-exporter (scrape Prometheus) | Permanente (solo intra-VPC) |
| 9308 | TCP | VPC CIDR | Kafka Exporter (scrape Prometheus) | Permanente (solo intra-VPC) |

**Despues de la evaluacion, cerrar los puertos publicos:**

| Puerto | Accion |
|---|---|
| 30090 | Eliminar regla 0.0.0.0/0, dejar solo VPC CIDR |
| 30300 | Eliminar regla 0.0.0.0/0, dejar solo VPC CIDR |

Los puertos 32092, 32093, 9100 y 9308 pueden quedar abiertos dentro de la VPC
sin riesgo porque no son accesibles desde internet.

### 18.3 Guion del video (5-8 minutos)

**Tiempo total recomendado: 7 minutos**

```
00:00 - 00:30  INTRO (30s)
  Mostrar en pantalla: kubectl get nodes -o wide
  Narrar: "Tenemos 4 nodos k3s en AWS: frontend, backend, analitico y monitoring.
  Hoy vamos a ver observabilidad con Prometheus y Grafana, Kafka para
  comunicacion asincrona, y dos fallas reales con su solucion."

00:30 - 01:30  ARQUITECTURA EN VIVO (60s)
  Mostrar: kubectl get pods -n alexandraquispe-19 -o wide
  Mostrar: kubectl get pods -n monitoring
  Mostrar: kubectl get kafka -n alexandraquispe-19
  Abrir Grafana dashboard AVSA, señalar los 5 paneles principales.
  Narrar: "Tres apps corriendo, Kafka con 2 topics, Prometheus scrapeando
  por NodePort porque la red de pods entre nodos esta bloqueada en AWS Academy."

01:30 - 02:30  KAFKA EN ACCION (60s)
  Crear un pedido via Swagger: POST /api/v1/orders
  Mostrar log del backend: "Publicado topic=pedido-creado"
  Mostrar log del analitico: "Kafka [pedido-creado] order=..."
  En Grafana: panel "mensajes por segundo" sube de 0 a 1
  En Grafana: panel "consumer lag" aparece brevemente y vuelve a 0
  Narrar: "El pedido se guarda en SQL Server y simultaneamente se publica
  en Kafka. El analitico lo consume en tiempo real. Lag = 0: sin atraso."

02:30 - 04:00  FALLA 1 — OOMKilled (90s)
  Ejecutar en terminal: patch de deployment a 200Mi de memoria
  Ejecutar: ab -n 2000 -c 50 http://IP_PUBLICA_BACKEND:30019/actuator/health
  En Grafana: mostrar RAM del pod subiendo hasta el limite
  Esperar el crash. Mostrar en Grafana: panel "razon del ultimo reinicio" = OOMKilled
  Ejecutar: kubectl describe pod -l app=avsa-backend-19 -n alexandraquispe-19 | grep "Exit Code"
  Mostrar: Exit Code: 137
  Ejecutar solucion: patch a 1024Mi
  En Grafana: mostrar RAM estabilizandose
  Narrar: "El pod murio con OOMKilled porque el heap JVM supero el limit del
  contenedor. La solucion es usar MaxRAMPercentage=75% sobre un limit adecuado."

04:00 - 05:30  FALLA 2 — Lag en Kafka con HPA (90s)
  Mostrar: kubectl get hpa -n alexandraquispe-19 (1 replica activa)
  Ejecutar: kafka-producer-perf-test.sh con 50000 mensajes
  En Grafana: panel "consumer lag" sube a 500, 1000+
  Alerta KafkaConsumerLagHigh se dispara (color rojo en Grafana)
  Mostrar: kubectl get hpa -n alexandraquispe-19 -w (replicas subiendo 1->2->3)
  En Grafana: CPU por pod baja porque la carga se distribuye
  En Grafana: consumer lag baja y llega a 0
  Narrar: "El HPA detecto que la CPU del consumidor supero el 60% y escalo
  a 3 replicas, una por particion del topic. El lag se elimino en 90 segundos."

05:30 - 06:30  ALERTAS (60s)
  Ir a Prometheus -> Alerts: mostrar PodCrashLoopBackOff y KafkaConsumerLagHigh
  en estado Firing o Resolved.
  Mostrar en Grafana: panel de reinicios con el contador de OOMKilled
  Narrar: "Las dos alertas que configuramos se dispararon durante las demos.
  En produccion estas alertas enviarian notificaciones a Slack o email."

06:30 - 07:00  CIERRE (30s)
  Mostrar: kubectl get pods -n alexandraquispe-19 (todos Running)
  Mostrar: kubectl get pods -n monitoring (todos Running)
  Narrar: "El sistema se recupero solo. Kubernetes reinicio el pod OOMKilled,
  el HPA escalo el consumidor Kafka, y la observabilidad estuvo activa durante
  todo el proceso. Fin de la demostracion."
```

### 18.4 Tabla de errores conocidos (todos los componentes)

| Componente | Error | Causa probable | Solucion rapida |
|---|---|---|---|
| deploy-monitoring.sh | `Missing variable` al inicio | Variable de entorno no exportada | `export VARIABLE=valor` antes de ejecutar el script |
| kube-prometheus-stack | `Pod Pending` en nodo monitoring | Nodo sin etiqueta `avsa-role=monitoring` | `kubectl label node NOMBRE avsa-role=monitoring` |
| kube-prometheus-stack | Grafana sin datos en paneles | Prometheus no scrapeando los targets | Ir a http://IP:30090/targets y verificar estado |
| Kafka | `Kafka not Ready` tras 10 min | RAM insuficiente en el nodo | `kubectl describe node NOMBRE` -> ver `Allocatable` |
| Kafka | Topic en estado `NotReady` | Replication factor > brokers disponibles | Verificar que `replicas: 1` en kafka-topics.yaml |
| Spring Boot | `/actuator/prometheus` retorna 404 | micrometer-registry-prometheus no en la imagen | Reconstruir y republicar la imagen con el pom.xml actualizado |
| FastAPI | `/metrics` retorna 404 | prometheus-fastapi-instrumentator no instalado | Reconstruir imagen con requirements.txt actualizado |
| FastAPI | Consumer Kafka no arranca | KAFKA_BOOTSTRAP mal configurado | `kubectl describe configmap avsa-analitico-configmap -n alexandraquispe-19` |
| HPA | `TARGETS: <unknown>/60%` | No hay `resources.requests.cpu` en el Deployment | `kubectl patch deployment avsa-analitico-19 ... requests/cpu 150m` |
| HPA | Replicas no suben | metrics-server no instalado o no listo | `kubectl get deployment metrics-server -n kube-system` |
| OOMKilled demo | Pod no muere con 200Mi | App aun no recibio suficiente carga | Aumentar concurrencia del ab: `-c 100` |
| Lag demo | HPA no escala | CPU no supera 60% con el test | Usar `--throughput -1` en kafka-producer-perf-test para envio sin limite |
| Security Group | Conexion rechazada a 30090/30300 | Puerto no abierto en AWS | Agregar regla inbound TCP en el Security Group del nodo monitoring |
| node-exporter | Paneles de nodo sin datos | Puerto 9100 bloqueado entre nodos | Agregar regla inbound TCP 9100 con origen VPC CIDR en todos los Security Groups |
