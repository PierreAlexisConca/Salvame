# Manual de Despliegue AVSA — T08 Alexandra Quispe
**Tiempo total: ~36 minutos | Tu trabajo real: ~8 minutos**

---

## Credenciales del sistema

| Qué | Usuario | Contraseña |
|---|---|---|
| Frontend App | `admin` | `admin123` |
| Frontend App | `alexandra` | `avsa2026` |
| Grafana | `admin` | `MonitorAvsa2026#` |
| SQL Server RDS | `sa` | `Avsa2026#` |
| MongoDB | sin auth | — |

---

## Paso 0 — Instalar herramientas (una sola vez en cada laptop)

### AWS CLI
Descarga e instala:
**[https://awscli.amazonaws.com/AWSCLIV2.msi](https://awscli.amazonaws.com/AWSCLIV2.msi)**

Verifica en Git Bash:
```bash
aws --version
# aws-cli/2.x.x
```

### Git Bash
Viene con [Git for Windows](https://git-scm.com/download/win).

### SSMS o DBeaver (para SQL Server)
- [SSMS](https://aka.ms/ssmsfullsetup)
- [DBeaver Community](https://dbeaver.io/download/)

### MongoDB Compass
[https://www.mongodb.com/try/download/compass](https://www.mongodb.com/try/download/compass)

---

## Paso 1 — Credenciales AWS Academy

1. AWS Academy → tu curso → **Iniciar Lab** → espera círculo **verde**
2. Clic **AWS Details** → clic **AWS CLI**
3. Verás esto:
```
[default]
aws_access_key_id=ASIA...
aws_secret_access_key=...
aws_session_token=...
```
4. Abre **Git Bash** y pega así (con `export` y MAYÚSCULAS):
```bash
export AWS_ACCESS_KEY_ID=ASIA...
export AWS_SECRET_ACCESS_KEY=...
export AWS_SESSION_TOKEN=...
```
5. Verifica:
```bash
aws sts get-caller-identity
# Debe mostrar tu Account ID: 385963052370
```

> ⚠️ Las credenciales expiran cada 4 horas. Si da `ExpiredToken`, repite desde el paso 1.

---

## Paso 2 — Setup automático de infraestructura

```bash
# Clonar el repo con tu token de GitHub
git clone -b develop https://ghp_TUTOKEN@github.com/AlexandraGuadalupeQuispeChavez/ASE251S4_T08-be.git
cd ASE251S4_T08-be

# Poner tu token en el script (solo en tu máquina, no hacer commit)
sed -i 's|GITHUB_TOKEN=""|GITHUB_TOKEN="ghp_TUTOKEN"|' eva-despliegue/setup-aws.sh

# Ejecutar
bash eva-despliegue/setup-aws.sh
```

El script hace todo solo en ~8 minutos:
- Crea Key Pair `avsa-key` → guarda `~/Downloads/avsa-key.pem`
- Crea Security Groups
- Lanza 5 EC2 con Elastic IPs fijas
- Crea RDS SQL Server
- Instala k3s, une workers, etiqueta nodos
- Clona repos y llena el `deploy.sh` con las IPs

**Mientras corre, haz el Paso 3 y 4 en paralelo.**

---

## Paso 3 — Cargar SQL Server (en paralelo)

Conectarse con SSMS o DBeaver:

| Campo | Valor |
|---|---|
| Server | endpoint RDS del output del setup |
| Login | `sa` |
| Password | `Avsa2026#` |
| Trust certificate | ✅ |

Ejecutar `01-create-full-schema.sql` con F5.

---

## Paso 4 — Cargar MongoDB (en paralelo)

MongoDB Compass → conectar a `mongodb://IP_MONGODB:27017`

MongoShell:
```js
use db_avsa
// pegar seed-mongodb-s4.js

use db_agrochemicals
// pegar el mismo seed
```

---

## Paso 5 — Desplegar la aplicación

Cuando el setup termine, conectarse al control:
```bash
ssh -i ~/Downloads/avsa-key.pem ubuntu@IP_CONTROL
bash ~/ASE251S4_T08-be/eva-despliegue/deploy.sh
```

Tarda ~18 minutos. Cuando aparezca `DESPLIEGUE COMPLETADO` continuar.

---

## Paso 6 — Verificar la aplicación

| URL | Qué es |
|---|---|
| `http://IP_CONTROL:30080` | Frontend App |
| `http://IP_BACKEND:30019/swagger-ui.html` | Swagger Backend |
| `http://IP_ANALITICO:30008/docs` | Swagger Analitico |
| `http://IP_MONITORING:30090` | Prometheus |
| `http://IP_MONITORING:30300` | Grafana |

Login frontend: `admin` / `admin123`

---

## Paso 7 — Configurar Prometheus

Abrir `http://IP_MONITORING:30090/targets`

Verificar que estos jobs estén **UP** (verde):
- `avsa-backend-nodeport` → scrapeando `/actuator/prometheus`
- `avsa-analitico-nodeport` → scrapeando `/metrics`
- `node-exporter-backend` → métricas del nodo
- `node-exporter-analitico` → métricas del nodo
- `node-exporter-frontend` → métricas del nodo

Si alguno está DOWN con "connection refused", esperar 2 minutos y refrescar — los pods pueden estar iniciando.

---

## Paso 8 — Importar dashboard en Grafana

1. Abrir `http://IP_MONITORING:30300`
2. Login: `admin` / `MonitorAvsa2026#`
3. Menú izquierdo → ícono de 4 cuadrados → **Dashboards** → **Import**
4. Clic en **"Upload dashboard JSON file"**
5. Seleccionar el archivo:
   ```
   ASE251S4_T08-be/eva-despliegue/monitoring/grafana-dashboard-avsa.json
   ```
6. En **"Select a Prometheus data source"** elegir **Prometheus**
7. Clic en **Import**

El dashboard muestra:
- CPU y RAM por pod
- CPU y RAM por nodo
- Métricas de Kafka (mensajes/s, lag) — aparecen cuando Kafka está Ready

---

## Paso 9 — Verificar Kafka y HPA

```bash
# En la EC2 control-plane:
kubectl get kafka -n alexandraquispe-19
kubectl get kafkatopic -n alexandraquispe-19
kubectl get hpa -n alexandraquispe-19
# Los 3 deben mostrar estado Ready
```

---

## Reutilizar en otra sesión de Academy (mismo lab)

Si ya tienes las EC2 levantadas de una sesión anterior:

```bash
# 1. Pegar credenciales nuevas de Academy
export AWS_ACCESS_KEY_ID=...
export AWS_SECRET_ACCESS_KEY=...
export AWS_SESSION_TOKEN=...

# 2. Volver a ejecutar el setup (es idempotente - reutiliza lo que existe)
cd ASE251S4_T08-be
bash eva-despliegue/setup-aws.sh

# 3. Conectarse y relanzar el deploy
ssh -i ~/Downloads/avsa-key.pem ubuntu@IP_CONTROL
bash ~/ASE251S4_T08-be/eva-despliegue/deploy.sh
```

Las **Elastic IPs son fijas** — las mismas IPs de siempre aunque hayas apagado las EC2.

---

## Errores conocidos y soluciones

| Error | Causa | Solución |
|---|---|---|
| `ExpiredToken` | Credenciales de Academy vencidas | Ir a Academy → AWS Details → AWS CLI → repegar |
| `No such file: avsa-key.pem` | .pem no está en Downloads | Restaurar de papelera o borrar key pair en AWS y reejecutar setup |
| Backend `CrashLoopBackOff` | Error en application.yml | El deploy.sh ya usa init container para corregirlo automáticamente |
| Pod `Pending` | Nodo sin etiqueta avsa-role | `kubectl label node NOMBRE avsa-role=VALOR --overwrite` |
| Kafka `not Ready` tras 10 min | RAM insuficiente | Verificar que el nodo monitoring es `t3.large` |
| Grafana sin datos | Prometheus no scrapeando | Ver `http://IP_MONITORING:30090/targets` |
| Login frontend falla | Backend sin datos SQL | Ejecutar `01-create-full-schema.sql` en SSMS |
