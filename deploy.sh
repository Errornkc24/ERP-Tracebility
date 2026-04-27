#!/bin/bash
# ERP Traceability - Full Deployment Script
# Auto-adapts to port_manager changes (network name + port remapping).

set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
TEST_NETWORK="$SCRIPT_DIR/test-network"
CHAINCODE_DIR="$SCRIPT_DIR/chaincode"
API_DIR="$SCRIPT_DIR/api"
COMPOSE_MAIN="$TEST_NETWORK/compose/compose-test-net.yaml"
COMPOSE_DOCKER="$TEST_NETWORK/compose/docker/docker-compose-test-net.yaml"
COMPOSE_CA="$TEST_NETWORK/compose/compose-ca.yaml"

CHANNEL_NAME="${CHANNEL_NAME:-mychannel}"
O2C_CC_NAME="erp-o2c"
R2C_CC_NAME="erp-r2c"
CC_VERSION="${CC_VERSION:-1.0}"
CC_SEQUENCE="${CC_SEQUENCE:-1}"

FABRIC_VERSION="2.5.15"
FABRIC_CA_VERSION="1.5.17"
FABRIC_MAJOR_MINOR="2.5"

GREEN='\033[0;32m'; YELLOW='\033[1;33m'; RED='\033[0;31m'; NC='\033[0m'
info()  { echo -e "${GREEN}[INFO]${NC} $1"; }
warn()  { echo -e "${YELLOW}[WARN]${NC} $1"; }
error() { echo -e "${RED}[ERROR]${NC} $1"; exit 1; }

# ─── Step 0: Detect network name + ports from compose files ───
info "Step 0: Detecting network configuration from compose files..."

PROJECT_NAME=$(grep -E '^export COMPOSE_PROJECT_NAME=' "$TEST_NETWORK/network.sh" | head -1 | cut -d= -f2 | tr -d '[:space:]"')
PROJECT_NAME="${PROJECT_NAME:-fabric_test}"

# Extract host ports from "    - HOSTPORT:CONTAINERPORT" lines (yq-free, works with pure grep/awk).
parse_port() {
  local container_port="$1" service_block_start="$2"
  awk -v svc="$service_block_start" -v cp="$container_port" '
    $0 ~ "^  " svc ":" { in_svc=1; next }
    in_svc && /^  [a-zA-Z0-9_.-]+:/ && $0 !~ "^  " svc ":" { in_svc=0 }
    in_svc && $0 ~ /^[[:space:]]*-[[:space:]]*[0-9]+:'"$container_port"'[[:space:]]*$/ {
      match($0, /[0-9]+:/); print substr($0, RSTART, RLENGTH-1); exit
    }
  ' "$COMPOSE_MAIN"
}

ORDERER_PORT=$(parse_port 7050 "orderer.example.com")
PEER0_ORG1_PORT=$(parse_port 7051 "peer0.org1.example.com")
PEER0_ORG2_PORT=$(parse_port 9051 "peer0.org2.example.com")

[ -n "$ORDERER_PORT" ]    || error "Could not detect orderer host port (7050 mapping) in $COMPOSE_MAIN"
[ -n "$PEER0_ORG1_PORT" ] || error "Could not detect peer0.org1 host port (7051 mapping) in $COMPOSE_MAIN"
[ -n "$PEER0_ORG2_PORT" ] || error "Could not detect peer0.org2 host port (9051 mapping) in $COMPOSE_MAIN"

info "  Project (docker network): $PROJECT_NAME"
info "  Orderer:    localhost:$ORDERER_PORT"
info "  Peer Org1:  localhost:$PEER0_ORG1_PORT"
info "  Peer Org2:  localhost:$PEER0_ORG2_PORT"

# ─── Step 0b: Pin image tags so `latest` drift doesn't break builds ───
info "Step 0b: Pinning image tags in compose files..."

sed -i -E "s|hyperledger/fabric-orderer:latest|hyperledger/fabric-orderer:${FABRIC_VERSION}|g" "$COMPOSE_MAIN"
sed -i -E "s|hyperledger/fabric-peer:latest|hyperledger/fabric-peer:${FABRIC_VERSION}|g" "$COMPOSE_MAIN" "$COMPOSE_DOCKER"
[ -f "$COMPOSE_CA" ] && sed -i -E "s|hyperledger/fabric-ca:latest|hyperledger/fabric-ca:${FABRIC_CA_VERSION}|g" "$COMPOSE_CA"

# ─── Step 0c: Sync docker chaincode-builder NETWORKMODE to project name ───
info "Step 0c: Aligning CORE_VM_DOCKER_HOSTCONFIG_NETWORKMODE=${PROJECT_NAME}..."
sed -i -E "s|(CORE_VM_DOCKER_HOSTCONFIG_NETWORKMODE=)[^[:space:]]+|\1${PROJECT_NAME}|g" "$COMPOSE_DOCKER"

# ─── Step 0d: Normalize chaincode go.mod versions ───
info "Step 0d: Normalizing chaincode go.mod versions..."
for gm in "$CHAINCODE_DIR/erp-o2c/go.mod" "$CHAINCODE_DIR/erp-r2c/go.mod"; do
  [ -f "$gm" ] && sed -i -E 's|^go[[:space:]]+1\.21(\.[0-9]+)?$|go 1.21|' "$gm"
done

# ─── Step 0e: Retag ccenv/baseos so peer's chaincode build uses Go 1.21+ ───
info "Step 0e: Pulling + retagging ccenv/baseos ${FABRIC_VERSION} as ${FABRIC_MAJOR_MINOR}..."
for img in fabric-ccenv fabric-baseos; do
  docker pull "hyperledger/${img}:${FABRIC_VERSION}" >/dev/null 2>&1 || warn "  pull ${img}:${FABRIC_VERSION} failed (offline?)"
  docker tag  "hyperledger/${img}:${FABRIC_VERSION}" "hyperledger/${img}:${FABRIC_MAJOR_MINOR}" 2>/dev/null || \
    warn "  tag ${img}:${FABRIC_VERSION} -> :${FABRIC_MAJOR_MINOR} skipped"
done

# ─── Step 1: Bring up test-network with CouchDB ───
info "Step 1: Starting Fabric test-network with CouchDB..."
cd "$TEST_NETWORK"
./network.sh down 2>/dev/null || true
docker rm -f $(docker ps -aq --filter "name=${PROJECT_NAME}_") 2>/dev/null || true
docker rm -f $(docker ps -aq --filter "name=dev-peer") 2>/dev/null || true
docker volume prune -f 2>/dev/null || true
./network.sh up createChannel -ca -s couchdb -c "$CHANNEL_NAME"
info "Test-network up on channel '$CHANNEL_NAME'"

# ─── Step 2+3: Deploy chaincodes ───
deploy_cc() {
  local name="$1" path="$2"
  info "Deploying $name..."
  ( cd "$path" && GO111MODULE=on go mod tidy && GO111MODULE=on go mod vendor )
  cd "$TEST_NETWORK"
  ./network.sh deployCC -ccn "$name" -ccp "$path" -ccl go -c "$CHANNEL_NAME" -ccv "$CC_VERSION" -ccs "$CC_SEQUENCE"
  info "  $name deployed"
}
deploy_cc "$O2C_CC_NAME" "$CHAINCODE_DIR/erp-o2c"
deploy_cc "$R2C_CC_NAME" "$CHAINCODE_DIR/erp-r2c"

# ─── Step 4: API deps ───
info "Step 4: Installing API dependencies..."
cd "$API_DIR"
npm install

# ─── Step 5: Write .env ───
info "Step 5: Writing $API_DIR/.env..."
cat > "$API_DIR/.env" << EOF
# Fabric Network Configuration (auto-generated by deploy.sh)
CHANNEL_NAME=$CHANNEL_NAME
O2C_CHAINCODE=$O2C_CC_NAME
R2C_CHAINCODE=$R2C_CC_NAME
MSP_ID=Org1MSP
PEER_ENDPOINT=localhost:$PEER0_ORG1_PORT
PEER_HOST_ALIAS=peer0.org1.example.com

# API
PORT=3001

# Seed — target record count per process (state-change versions count toward total)
SEED_O2C_TARGET=1000
SEED_R2C_TARGET=1000
SEED_BATCH_SIZE=200
EOF

# ─── Step 6: Verify via peer CLI using detected ports ───
info "Step 6: Verifying chaincode deployment (peer invoke InitLedger)..."
export PATH="$TEST_NETWORK/../bin:$PATH"
export FABRIC_CFG_PATH="$TEST_NETWORK/../config/"
export CORE_PEER_TLS_ENABLED=true
export CORE_PEER_LOCALMSPID="Org1MSP"
export CORE_PEER_TLS_ROOTCERT_FILE="$TEST_NETWORK/organizations/peerOrganizations/org1.example.com/peers/peer0.org1.example.com/tls/ca.crt"
export CORE_PEER_MSPCONFIGPATH="$TEST_NETWORK/organizations/peerOrganizations/org1.example.com/users/Admin@org1.example.com/msp"
export CORE_PEER_ADDRESS="localhost:$PEER0_ORG1_PORT"

ORDERER_CA="$TEST_NETWORK/organizations/ordererOrganizations/example.com/orderers/orderer.example.com/msp/tlscacerts/tlsca.example.com-cert.pem"
ORG1_TLS="$TEST_NETWORK/organizations/peerOrganizations/org1.example.com/peers/peer0.org1.example.com/tls/ca.crt"
ORG2_TLS="$TEST_NETWORK/organizations/peerOrganizations/org2.example.com/peers/peer0.org2.example.com/tls/ca.crt"

invoke_init() {
  local cc="$1"
  peer chaincode invoke -o "localhost:$ORDERER_PORT" \
    --ordererTLSHostnameOverride orderer.example.com \
    --tls --cafile "$ORDERER_CA" \
    -C "$CHANNEL_NAME" -n "$cc" \
    --peerAddresses "localhost:$PEER0_ORG1_PORT" --tlsRootCertFiles "$ORG1_TLS" \
    --peerAddresses "localhost:$PEER0_ORG2_PORT" --tlsRootCertFiles "$ORG2_TLS" \
    -c '{"function":"InitLedger","Args":[]}' 2>&1 \
    && info "  $cc: InitLedger OK" || warn "  $cc: InitLedger returned warning"
}
invoke_init "$O2C_CC_NAME"
invoke_init "$R2C_CC_NAME"

echo ""
info "============================================"
info "  Deployment Complete!"
info "============================================"
echo ""
info "Network:    $PROJECT_NAME (Fabric $FABRIC_VERSION + CouchDB)"
info "Channel:    $CHANNEL_NAME"
info "Chaincodes: $O2C_CC_NAME, $R2C_CC_NAME (v$CC_VERSION seq $CC_SEQUENCE)"
info "Endpoints:  orderer=localhost:$ORDERER_PORT  peer0.org1=localhost:$PEER0_ORG1_PORT  peer0.org2=localhost:$PEER0_ORG2_PORT"
echo ""
info "Start API:      cd $API_DIR && npm start"
info "Start frontend: cd $SCRIPT_DIR/frontend && npm run dev"
info "Tear down:      cd $TEST_NETWORK && ./network.sh down"
echo ""
