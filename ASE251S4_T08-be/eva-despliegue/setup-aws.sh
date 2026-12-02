#!/bin/bash
# ================================================================
# setup-aws.sh — AVSA T08
# Levanta la infraestructura AWS y deja ~/.avsa-env en EC2 Control
#
# USO:
#   export GITHUB_TOKEN="tu_token_github"
#   bash setup-aws.sh
# ================================================================

set -euo pipefail

REGION="us-east-1"
AMI="ami-0e2c8caa4b6378d8c"   # Ubuntu 24.04 LTS us-east-1
KEY_NAME="avsa-key"
KEY_FILE="$HOME/Downloads/avsa-key.pem"

SQLSERVER_PASSWORD="${SQLSERVER_PASSWORD:-Avsa2026#}"
GRAFANA_PASSWORD="${GRAFANA_PASSWORD:-MonitorAvsa2026#}"
GITHUB_TOKEN="${GITHUB_TOKEN:-}"
GITHUB_USER="${GITHUB_USER:-AlexandraGuadalupeQuispeChavez}"

echo ""
echo "============================================================"
echo "   AVSA T08 — Setup AWS Infraestructura"
echo "============================================================"
echo ""

# -- Verificar AWS CLI -------------------------------------------
if ! aws sts get-caller-identity --region "$REGION" &>/dev/null; then
  echo "ERROR: AWS CLI no esta configurado o las credenciales expiraron."
  echo "  Ve a AWS Academy -> AWS Details -> AWS CLI y pega las credenciales."
  exit 1
fi
echo "OK -- AWS CLI configurado"
ACCOUNT=$(aws sts get-caller-identity --query Account --output text)
echo "     Cuenta: $ACCOUNT  Region: $REGION"

if [[ -z "$GITHUB_TOKEN" ]]; then
  echo ""
  echo "ERROR: GITHUB_TOKEN no definido."
  echo "  Ejecuta: export GITHUB_TOKEN='tu_token_con_permiso_repo'"
  exit 1
fi
echo "OK -- GitHub token configurado"
echo ""

# ================================================================
# PASO 1: Key Pair
# ================================================================
echo "[1/9] Verificando/creando Key Pair $KEY_NAME..."
if aws ec2 describe-key-pairs --key-names "$KEY_NAME" --region "$REGION" &>/dev/null; then
  echo "  Ya existe $KEY_NAME -- se reutiliza"
  if [[ ! -f "$KEY_FILE" ]]; then
    echo "  ADVERTENCIA: No se encuentra $KEY_FILE en tu maquina."
  fi
else
  mkdir -p "$(dirname "$KEY_FILE")"
  aws ec2 create-key-pair \
    --key-name "$KEY_NAME" \
    --query "KeyMaterial" \
    --output text \
    --region "$REGION" > "$KEY_FILE"
  chmod 400 "$KEY_FILE"
  echo "  OK -- Guardado en $KEY_FILE"
fi
echo ""

# ================================================================
# PASO 2: Security Groups
# ================================================================
echo "[2/9] Verificando/creando Security Groups..."

VPC_ID=$(aws ec2 describe-vpcs \
  --filters "Name=isDefault,Values=true" \
  --query "Vpcs[0].VpcId" \
  --output text \
  --region "$REGION")
echo "  VPC default: $VPC_ID"

_sg_id() {
  aws ec2 describe-security-groups \
    --filters "Name=group-name,Values=$1" "Name=vpc-id,Values=$VPC_ID" \
    --query "SecurityGroups[0].GroupId" \
    --output text \
    --region "$REGION" 2>/dev/null || echo "None"
}

SG_K8S=$(_sg_id "avsa-k8s")
if [[ "$SG_K8S" == "None" || -z "$SG_K8S" ]]; then
  SG_K8S=$(aws ec2 create-security-group \
    --group-name "avsa-k8s" \
    --description "K8s nodes AVSA" \
    --vpc-id "$VPC_ID" \
    --query "GroupId" --output text --region "$REGION")
  for PORT in 22 6443 10250 30080 30019 30008 30090 30300 32092 9100; do
    aws ec2 authorize-security-group-ingress \
      --group-id "$SG_K8S" --protocol tcp --port "$PORT" \
      --cidr 0.0.0.0/0 --region "$REGION" &>/dev/null || true
  done
  aws ec2 authorize-security-group-ingress \
    --group-id "$SG_K8S" --protocol udp --port 8472 \
    --cidr 0.0.0.0/0 --region "$REGION" &>/dev/null || true
  echo "  OK -- avsa-k8s: $SG_K8S"
else
  echo "  Ya existe avsa-k8s: $SG_K8S"
fi

SG_MONGO=$(_sg_id "avsa-mongodb")
if [[ "$SG_MONGO" == "None" || -z "$SG_MONGO" ]]; then
  SG_MONGO=$(aws ec2 create-security-group \
    --group-name "avsa-mongodb" \
    --description "MongoDB AVSA" \
    --vpc-id "$VPC_ID" \
    --query "GroupId" --output text --region "$REGION")
  for PORT in 22 27017; do
    aws ec2 authorize-security-group-ingress \
      --group-id "$SG_MONGO" --protocol tcp --port "$PORT" \
      --cidr 0.0.0.0/0 --region "$REGION" &>/dev/null || true
  done
  echo "  OK -- avsa-mongodb: $SG_MONGO"
else
  echo "  Ya existe avsa-mongodb: $SG_MONGO"
fi

SG_RDS=$(_sg_id "avsa-rds")
if [[ "$SG_RDS" == "None" || -z "$SG_RDS" ]]; then
  SG_RDS=$(aws ec2 create-security-group \
    --group-name "avsa-rds" \
    --description "RDS SQL Server AVSA" \
    --vpc-id "$VPC_ID" \
    --query "GroupId" --output text --region "$REGION")
  aws ec2 authorize-security-group-ingress \
    --group-id "$SG_RDS" --protocol tcp --port 1433 \
    --cidr 0.0.0.0/0 --region "$REGION" &>/dev/null || true
  echo "  OK -- avsa-rds: $SG_RDS"
else
  echo "  Ya existe avsa-rds: $SG_RDS"
fi
echo ""

# ================================================================
# PASO 3: Lanzar EC2s y asignar Elastic IPs
# ================================================================
echo "[3/9] Lanzando EC2s..."

USER_DATA_CONTROL=$(cat <<'USERDATA'
#!/bin/bash
set -e
for i in $(seq 1 10); do
  apt-get update -y -qq && break || sleep 5
done
apt-get install -y -qq git curl dnsutils
curl -sfL https://get.k3s.io | sh -
mkdir -p /home/ubuntu/.kube
cp /etc/rancher/k3s/k3s.yaml /home/ubuntu/.kube/config
chown -R ubuntu:ubuntu /home/ubuntu/.kube
grep -q KUBECONFIG /home/ubuntu/.bashrc || echo 'export KUBECONFIG=/home/ubuntu/.kube/config' >> /home/ubuntu/.bashrc
USERDATA
)

USER_DATA_WORKER=$(cat <<'USERDATA'
#!/bin/bash
set -e
for i in $(seq 1 10); do
  apt-get update -y -qq && break || sleep 5
done
apt-get install -y -qq curl
USERDATA
)

USER_DATA_MONGO=$(cat <<'USERDATA'
#!/bin/bash
set -e
for i in $(seq 1 10); do
  apt-get update -y -qq && break || sleep 5
done
apt-get install -y -qq docker.io
systemctl enable docker
systemctl start docker
docker ps -a --format '{{.Names}}' | grep -q '^mongo-avsa$' || \
  docker run -d --name mongo-avsa --restart always -p 27017:27017 -v mongo_data:/data/db mongo:7.0
USERDATA
)

_launch_ec2() {
  local NAME=$1 TYPE=$2 SG=$3 UDATA=$4
  EXISTING=$(aws ec2 describe-instances \
    --filters "Name=tag:Name,Values=$NAME" "Name=instance-state-name,Values=running,pending,stopped" \
    --query "Reservations[0].Instances[0].InstanceId" \
    --output text --region "$REGION" 2>/dev/null || echo "None")
  if [[ "$EXISTING" != "None" && "$EXISTING" != "null" && -n "$EXISTING" ]]; then
    echo "  Ya existe $NAME: $EXISTING" >&2
    echo "$EXISTING"
    return
  fi
  ID=$(aws ec2 run-instances \
    --image-id "$AMI" \
    --instance-type "$TYPE" \
    --key-name "$KEY_NAME" \
    --security-group-ids "$SG" \
    --associate-public-ip-address \
    --block-device-mappings '[{"DeviceName":"/dev/sda1","Ebs":{"VolumeSize":25,"VolumeType":"gp3"}}]' \
    --user-data "$UDATA" \
    --tag-specifications "ResourceType=instance,Tags=[{Key=Name,Value=$NAME}]" \
    --query "Instances[0].InstanceId" \
    --output text --region "$REGION")
  echo "  OK -- $NAME: $ID" >&2
  echo "$ID"
}

ID_CONTROL=$(_launch_ec2    "avsa-k8s-control"    "t3.medium" "$SG_K8S"   "$USER_DATA_CONTROL")
ID_BACKEND=$(_launch_ec2    "avsa-k8s-backend"    "t3.medium" "$SG_K8S"   "$USER_DATA_WORKER")
ID_ANALITICO=$(_launch_ec2  "avsa-k8s-analitico"  "t3.medium" "$SG_K8S"   "$USER_DATA_WORKER")
ID_MONITORING=$(_launch_ec2 "avsa-k8s-monitoring" "t3.large"  "$SG_K8S"   "$USER_DATA_WORKER")
ID_MONGO=$(_launch_ec2       "avsa-mongodb"        "t3.medium" "$SG_MONGO" "$USER_DATA_MONGO")
echo ""

echo "  Esperando instancias running y asignando Elastic IPs..."
for ID in $ID_CONTROL $ID_BACKEND $ID_ANALITICO $ID_MONITORING $ID_MONGO; do
  aws ec2 wait instance-running --instance-ids "$ID" --region "$REGION"
done

_allocate_eip() {
  local NAME=$1 INSTANCE_ID=$2
  EIP_ALLOC=$(aws ec2 describe-addresses \
    --filters "Name=tag:Name,Values=eip-$NAME" \
    --query "Addresses[0].AllocationId" \
    --output text --region "$REGION" 2>/dev/null || echo "None")
  if [[ "$EIP_ALLOC" == "None" || -z "$EIP_ALLOC" ]]; then
    EIP_ALLOC=$(aws ec2 allocate-address \
      --domain vpc \
      --query "AllocationId" \
      --output text --region "$REGION")
    aws ec2 create-tags --resources "$EIP_ALLOC" \
      --tags "Key=Name,Value=eip-$NAME" --region "$REGION"
  fi
  aws ec2 associate-address \
    --instance-id "$INSTANCE_ID" \
    --allocation-id "$EIP_ALLOC" \
    --region "$REGION" &>/dev/null || true
  aws ec2 describe-addresses \
    --allocation-ids "$EIP_ALLOC" \
    --query "Addresses[0].PublicIp" \
    --output text --region "$REGION"
}

IP_PUB_CONTROL=$(_allocate_eip    "avsa-control"    "$ID_CONTROL")
IP_PUB_BACKEND=$(_allocate_eip    "avsa-backend"    "$ID_BACKEND")
IP_PUB_ANALITICO=$(_allocate_eip  "avsa-analitico"  "$ID_ANALITICO")
IP_PUB_MONITORING=$(_allocate_eip "avsa-monitoring" "$ID_MONITORING")
IP_PUB_MONGO=$(_allocate_eip      "avsa-mongodb"    "$ID_MONGO")

echo "  OK -- Elastic IPs asignadas:"
echo "    Control:    $IP_PUB_CONTROL"
echo "    Backend:    $IP_PUB_BACKEND"
echo "    Analitico:  $IP_PUB_ANALITICO"
echo "    Monitoring: $IP_PUB_MONITORING"
echo "    MongoDB:    $IP_PUB_MONGO"
echo ""

# ================================================================
# PASO 4: RDS SQL Server
# ================================================================
echo "[4/9] Verificando/creando RDS SQL Server Express..."
DB_EXISTS=$(aws rds describe-db-instances \
  --db-instance-identifier "avsa-sqlserver" \
  --query "DBInstances[0].DBInstanceStatus" \
  --output text --region "$REGION" 2>/dev/null || echo "none")

if [[ "$DB_EXISTS" == "none" ]]; then
  SUBNET_IDS=$(aws ec2 describe-subnets \
    --filters "Name=vpc-id,Values=$VPC_ID" \
    --query "Subnets[*].SubnetId" \
    --output text --region "$REGION" | tr '\t' ',')
  aws rds create-db-subnet-group \
    --db-subnet-group-name "avsa-subnet-group" \
    --db-subnet-group-description "AVSA subnet group" \
    --subnet-ids $(echo "$SUBNET_IDS" | tr ',' ' ') \
    --region "$REGION" &>/dev/null || true
  aws rds create-db-instance \
    --db-instance-identifier "avsa-sqlserver" \
    --db-instance-class "db.t3.micro" \
    --engine "sqlserver-ex" \
    --engine-version "15.00.4415.2.v1" \
    --master-username "sa" \
    --master-user-password "$SQLSERVER_PASSWORD" \
    --allocated-storage 20 \
    --vpc-security-group-ids "$SG_RDS" \
    --db-subnet-group-name "avsa-subnet-group" \
    --publicly-accessible \
    --no-multi-az \
    --region "$REGION" &>/dev/null
  echo "  OK -- RDS en creacion..."
else
  echo "  Ya existe RDS avsa-sqlserver: $DB_EXISTS"
fi
echo ""

# ================================================================
# PASO 5: Obtener IPs privadas EC2
# ================================================================
echo "[5/9] Obteniendo IPs privadas EC2..."
_private_ip() {
  aws ec2 describe-instances --instance-ids "$1" \
    --query "Reservations[0].Instances[0].PrivateIpAddress" \
    --output text --region "$REGION"
}

IP_PRIV_CONTROL=$(_private_ip "$ID_CONTROL")
IP_PRIV_BACKEND=$(_private_ip "$ID_BACKEND")
IP_PRIV_ANALITICO=$(_private_ip "$ID_ANALITICO")
IP_PRIV_MONITORING=$(_private_ip "$ID_MONITORING")

SSH_CTL="ssh -i $KEY_FILE -o StrictHostKeyChecking=no -o ConnectTimeout=10 ubuntu@$IP_PUB_CONTROL"

# ================================================================
# PASO 6: Esperar cloud-init y verificar/instalar k3s en control
# ================================================================
echo "[6/9] Esperando SSH y cloud-init en control-plane..."
for i in $(seq 1 30); do
  if $SSH_CTL "echo OK" &>/dev/null; then
    break
  fi
  echo "  Esperando SSH en control... ($i/30)"
  sleep 10
done

echo "  Esperando a que cloud-init termine en control..."
$SSH_CTL "cloud-init status --wait >/dev/null 2>&1 || true"

K3S_OK=$($SSH_CTL "test -f ~/.kube/config && sudo kubectl --kubeconfig /etc/rancher/k3s/k3s.yaml get nodes &>/dev/null && echo yes || echo no" 2>/dev/null || echo "no")

if [[ "$K3S_OK" != "yes" ]]; then
  echo "  Instalando k3s..."
  $SSH_CTL "sudo apt-get update -y -qq && sudo apt-get install -y -qq git curl dnsutils && \
    curl -sfL https://get.k3s.io | sh - && \
    mkdir -p /home/ubuntu/.kube && \
    sudo cp /etc/rancher/k3s/k3s.yaml /home/ubuntu/.kube/config && \
    sudo chown -R ubuntu:ubuntu /home/ubuntu/.kube && \
    grep -q KUBECONFIG /home/ubuntu/.bashrc || echo 'export KUBECONFIG=/home/ubuntu/.kube/config' >> /home/ubuntu/.bashrc"
else
  $SSH_CTL "test -f ~/.kube/config || (mkdir -p ~/.kube && sudo cp /etc/rancher/k3s/k3s.yaml ~/.kube/config && sudo chown -R ubuntu:ubuntu ~/.kube)"
fi

for i in $(seq 1 36); do
  if $SSH_CTL "KUBECONFIG=/home/ubuntu/.kube/config kubectl get nodes" &>/dev/null; then
    echo "  OK -- k3s control listo"
    break
  fi
  echo "  Esperando API de k3s... ($i/36)"
  sleep 10
done

K3S_TOKEN=$($SSH_CTL "sudo cat /var/lib/rancher/k3s/server/node-token")
echo ""

# ================================================================
# PASO 7: Unir workers y esperar nodos Ready
# ================================================================
echo "[7/9] Uniendo workers y esperando nodos Ready..."

_in_cluster() {
  $SSH_CTL "KUBECONFIG=/home/ubuntu/.kube/config kubectl get nodes -o wide --no-headers 2>/dev/null | grep -qw '$1' && echo yes || echo no"
}

for NODE_DATA in "$IP_PUB_BACKEND:$IP_PRIV_BACKEND" "$IP_PUB_ANALITICO:$IP_PRIV_ANALITICO" "$IP_PUB_MONITORING:$IP_PRIV_MONITORING"; do
  NODE_PUB=$(echo "$NODE_DATA" | cut -d: -f1)
  NODE_PRIV=$(echo "$NODE_DATA" | cut -d: -f2)
  if [[ "$(_in_cluster "$NODE_PRIV")" != "yes" ]]; then
    echo "  Uniendo $NODE_PUB..."
    ssh -i "$KEY_FILE" -o StrictHostKeyChecking=no -o ConnectTimeout=10 ubuntu@"$NODE_PUB" \
      "cloud-init status --wait >/dev/null 2>&1 || true
       command -v curl >/dev/null || (sudo apt-get update -y -qq && sudo apt-get install -y -qq curl)
       curl -sfL https://get.k3s.io | K3S_URL=https://$IP_PRIV_CONTROL:6443 K3S_TOKEN=$K3S_TOKEN sh -" &
  else
    echo "  $NODE_PUB ya en el cluster"
  fi
done
wait

for i in $(seq 1 40); do
  READY_COUNT=$($SSH_CTL "KUBECONFIG=/home/ubuntu/.kube/config kubectl get nodes --no-headers 2>/dev/null | grep -c ' Ready'" 2>/dev/null || echo "0")
  if [[ "$READY_COUNT" -ge 4 ]]; then
    echo "  OK -- 4 nodos en estado Ready"
    break
  fi
  echo "  Esperando 4 nodos Ready (actuales: $READY_COUNT/4)... ($i/40)"
  sleep 10
done
echo ""

# ================================================================
# PASO 8: Etiquetar nodos
# ================================================================
echo "[8/9] Etiquetando nodos..."

_node_by_ip() {
  $SSH_CTL "KUBECONFIG=/home/ubuntu/.kube/config kubectl get nodes -o wide --no-headers 2>/dev/null | grep -w '$1' | awk '{print \$1}'"
}

NODE_CONTROL=$(_node_by_ip "$IP_PRIV_CONTROL")
NODE_BACKEND=$(_node_by_ip "$IP_PRIV_BACKEND")
NODE_ANALITICO=$(_node_by_ip "$IP_PRIV_ANALITICO")
NODE_MONITORING=$(_node_by_ip "$IP_PRIV_MONITORING")

$SSH_CTL "
  export KUBECONFIG=/home/ubuntu/.kube/config
  kubectl label node '$NODE_CONTROL'    avsa-role=frontend   --overwrite
  kubectl label node '$NODE_BACKEND'    avsa-role=backend    --overwrite
  kubectl label node '$NODE_ANALITICO'  avsa-role=analitico  --overwrite
  kubectl label node '$NODE_MONITORING' avsa-role=monitoring --overwrite
  kubectl get nodes --show-labels | grep avsa-role
"
echo ""

# ================================================================
# PASO 9: Clonar repos, resolver RDS y escribir ~/.avsa-env
# ================================================================
echo "[9/9] Clonando repos, resolviendo RDS y escribiendo ~/.avsa-env..."

$SSH_CTL "
  cd ~
  if [[ ! -d ASE251S4_T08-be/.git ]]; then
    git clone -b develop https://$GITHUB_TOKEN@github.com/$GITHUB_USER/ASE251S4_T08-be.git
  else
    git -C ASE251S4_T08-be remote set-url origin https://$GITHUB_TOKEN@github.com/$GITHUB_USER/ASE251S4_T08-be.git
    git -C ASE251S4_T08-be pull
  fi

  if [[ ! -d ASE251S4_T08-fe/.git ]]; then
    git clone -b develop https://$GITHUB_TOKEN@github.com/$GITHUB_USER/ASE251S4_T08-fe.git
  else
    git -C ASE251S4_T08-fe remote set-url origin https://$GITHUB_TOKEN@github.com/$GITHUB_USER/ASE251S4_T08-fe.git
    git -C ASE251S4_T08-fe pull
  fi

  if [[ ! -d ASE251S4_T08_ba/.git ]]; then
    git clone -b develop https://$GITHUB_TOKEN@github.com/$GITHUB_USER/ASE251S4_T08_ba.git
  else
    git -C ASE251S4_T08_ba remote set-url origin https://$GITHUB_TOKEN@github.com/$GITHUB_USER/ASE251S4_T08_ba.git
    git -C ASE251S4_T08_ba pull
  fi
  chmod +x ~/ASE251S4_T08-be/eva-despliegue/deploy.sh 2>/dev/null || true
"

echo "  Esperando que avsa-sqlserver este available..."
aws rds wait db-instance-available --db-instance-identifier "avsa-sqlserver" --region "$REGION"

RDS_ENDPOINT=$(aws rds describe-db-instances \
  --db-instance-identifier "avsa-sqlserver" \
  --query "DBInstances[0].Endpoint.Address" \
  --output text --region "$REGION")

IP_PRIVADA_RDS=""
for i in $(seq 1 15); do
  IP_PRIVADA_RDS=$($SSH_CTL "getent ahostsv4 '$RDS_ENDPOINT' 2>/dev/null | awk '{print \$1}' | head -n 1" || true)
  [[ -n "$IP_PRIVADA_RDS" ]] && break
  sleep 4
done

if [[ -z "$IP_PRIVADA_RDS" ]]; then
  echo "ERROR: No se pudo resolver la IP privada IPv4 de $RDS_ENDPOINT"
  exit 1
fi

$SSH_CTL "cat > /home/ubuntu/.avsa-env << 'ENVEOF'
export IP_PUBLICA_MONGODB=\"$IP_PUB_MONGO\"
export IP_PRIVADA_RDS=\"$IP_PRIVADA_RDS\"
export IP_PUBLICA_CONTROL=\"$IP_PUB_CONTROL\"
export IP_PUBLICA_BACKEND=\"$IP_PUB_BACKEND\"
export IP_PUBLICA_ANALITICO=\"$IP_PUB_ANALITICO\"
export IP_PUBLICA_MONITORING=\"$IP_PUB_MONITORING\"
export SQLSERVER_PASSWORD=\"$SQLSERVER_PASSWORD\"
export GRAFANA_PASSWORD=\"$GRAFANA_PASSWORD\"
ENVEOF
chmod 600 /home/ubuntu/.avsa-env
grep -q '\.avsa-env' /home/ubuntu/.bashrc || echo '[ -f ~/.avsa-env ] && source ~/.avsa-env' >> /home/ubuntu/.bashrc"

echo ""
echo "============================================================"
echo "   INFRAESTRUCTURA LISTA"
echo "============================================================"
echo "  Control:       $IP_PUB_CONTROL (priv: $IP_PRIV_CONTROL)"
echo "  Backend:       $IP_PUB_BACKEND (priv: $IP_PRIV_BACKEND)"
echo "  Analitico:     $IP_PUB_ANALITICO (priv: $IP_PRIV_ANALITICO)"
echo "  Monitoring:    $IP_PUB_MONITORING (priv: $IP_PRIV_MONITORING)"
echo "  MongoDB:       $IP_PUB_MONGO"
echo "  RDS Endpoint:  $RDS_ENDPOINT"
echo "  RDS IP Priv:   $IP_PRIVADA_RDS"
echo ""
echo "  Siguiente paso:"
echo "  ssh -i $KEY_FILE ubuntu@$IP_PUB_CONTROL"
echo "  bash ~/ASE251S4_T08-be/eva-despliegue/deploy.sh"
echo "============================================================"