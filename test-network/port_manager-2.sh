#!/bin/bash

# ============================================================================
# Blocinfra Port Manager v5.0 - Multi-Network Support
# ============================================================================
# Changes:
#   1. External ports in compose 'ports:' section (left side of X:Y)
#   2. localhost:PORT in scripts (host-to-container connections)
#   3. localhost-PORT- in certificate filenames
#   4. Network name in compose files
#   5. Container names (prefix with network name)
#   6. Sets COMPOSE_PROJECT_NAME in network.sh (handles volume prefixing automatically)
#   7. Updates clearContainers to only affect this network's containers
#   8. Updates volume removal command in network.sh
#
# v5.0 Changes:
#   - Removed manual volume name prefixing - let COMPOSE_PROJECT_NAME handle it
#   - This avoids double-prefixing issues (e.g., blocinfra_blocinfra_orderer)
# v4.2 Fixes:
#   - Added COMPOSE_PROJECT_NAME export to network.sh
# v4.1 Fixes:
#   - Fixed awk pattern bug that prevented volume definitions from being updated
#
# This allows multiple Fabric networks to run simultaneously!
# ============================================================================

# set -e  # Disabled - grep returns non-zero on no match which causes early exit

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SCRIPT_NAME="$(basename "${BASH_SOURCE[0]}")"

# Default values
OLD_NETWORK="fabric_test"
NEW_NETWORK=""
START_PORT=20000
COMPOSE_ONLY=false

# Original Fabric ports and their descriptions
declare -A PORTS=(
    [3000]="Grafana"
    [5984]="CouchDB Org1"
    [7050]="Orderer Listen"
    [7051]="Peer0.Org1 Listen"
    [7052]="Peer0.Org1 Chaincode"
    [7053]="Orderer Admin"
    [7054]="CA Org1"
    [7055]="Orderer2 Admin"
    [7057]="Orderer3 Admin"
    [7059]="Orderer4 Admin"
    [7984]="CouchDB Org2"
    [8054]="CA Org2"
    [8080]="cAdvisor"
    [9051]="Peer0.Org2 Listen"
    [9052]="Peer0.Org2 Chaincode"
    [9054]="CA Orderer"
    [9090]="Prometheus"
    [9100]="Node Exporter"
    [9443]="Orderer Operations"
    [9444]="Peer0.Org1 Operations"
    [9445]="Peer0.Org2 Operations"
    [9984]="CouchDB Org3"
    [11051]="Peer0.Org3 Listen"
    [11052]="Peer0.Org3 Chaincode"
    [11054]="CA Org3"
    [17054]="CA Org1 Operations"
    [18054]="CA Org2 Operations"
    [19054]="CA Orderer Operations"
)

# Container names that need to be prefixed
CONTAINERS=(
    "orderer.example.com"
    "orderer2.example.com"
    "orderer3.example.com"
    "orderer4.example.com"
    "peer0.org1.example.com"
    "peer0.org2.example.com"
    "peer0.org3.example.com"
    "ca_org1"
    "ca_org2"
    "ca_org3"
    "ca_orderer"
    "couchdb0"
    "couchdb1"
    "couchdb2"
    "couchdb3"
    "cli"
)

# Volume names that need to be prefixed
VOLUMES=(
    "orderer.example.com"
    "orderer2.example.com"
    "orderer3.example.com"
    "orderer4.example.com"
    "peer0.org1.example.com"
    "peer0.org2.example.com"
    "peer0.org3.example.com"
)

declare -A PORT_MAP

# Check if port is available
check_port() {
    local port=$1
    ! ss -tuln 2>/dev/null | grep -q ":${port} " && \
    ! netstat -tuln 2>/dev/null | grep -q ":${port} "
}

# Build port mappings
build_mappings() {
    echo -e "${BLUE}Building port mappings from ${START_PORT}...${NC}"
    local next=$START_PORT

    for orig in $(echo "${!PORTS[@]}" | tr ' ' '\n' | sort -n); do
        while ! check_port $next; do
            ((next++))
        done
        PORT_MAP[$orig]=$next
        ((next++))
    done
    echo -e "${GREEN}Created ${#PORT_MAP[@]} port mappings${NC}"
}

# Load previous state if exists - maps original Fabric port -> last assigned host port
declare -A PREV_MAP
load_previous_state() {
    local state_file="$SCRIPT_DIR/.port_state"
    if [[ -f "$state_file" ]]; then
        while IFS='=' read -r k v; do
            [[ -n "$k" && -n "$v" && "$k" != "OLD_NETWORK" ]] && PREV_MAP[$k]=$v
        done < "$state_file"
        echo -e "${BLUE}Loaded previous state: ${#PREV_MAP[@]} mappings${NC}"
    else
        # Auto-detect previous mappings by scanning compose files
        # Looking for ports section: "- HOSTPORT:CONTAINERPORT" patterns (with leading hyphen)
        echo -e "${BLUE}Auto-detecting previous mappings from compose files...${NC}"
        for orig in "${!PORTS[@]}"; do
            local found=$(grep -hoE "^[[:space:]]+-[[:space:]]*[\"']?[0-9]+:${orig}[\"']?[[:space:]]*$" $(find "$SCRIPT_DIR" -type f \( -name "*.yaml" -o -name "*.yml" \) ! -path "*/.port_backup_*" 2>/dev/null) 2>/dev/null | head -1 | grep -oE "[0-9]+:${orig}" | cut -d: -f1)
            [[ -n "$found" && "$found" != "$orig" ]] && PREV_MAP[$orig]=$found
        done
        echo -e "${BLUE}Auto-detected ${#PREV_MAP[@]} previous mappings${NC}"
    fi
}

save_state() {
    local state_file="$SCRIPT_DIR/.port_state"
    > "$state_file"
    for orig in "${!PORT_MAP[@]}"; do
        echo "${orig}=${PORT_MAP[$orig]}" >> "$state_file"
    done
    echo "OLD_NETWORK=${NEW_NETWORK}" >> "$state_file"
}

# Load previous network name
load_previous_network() {
    local state_file="$SCRIPT_DIR/.port_state"
    if [[ -f "$state_file" ]]; then
        local prev=$(grep "^OLD_NETWORK=" "$state_file" | cut -d= -f2)
        [[ -n "$prev" ]] && OLD_NETWORK="$prev"
    fi
}

# Create backup
create_backup() {
    local backup_dir="$SCRIPT_DIR/.port_backup_$(date +%Y%m%d_%H%M%S)"
    echo -e "${YELLOW}Creating backup: ${backup_dir}${NC}"
    mkdir -p "$backup_dir"

    # Backup compose files (skip nested backups)
    find "$SCRIPT_DIR" -type f \( -name "*.yaml" -o -name "*.yml" \) ! -path "*/.port_backup_*" | grep -E "(compose|docker)" | while read f; do
        local rel="${f#$SCRIPT_DIR/}"
        mkdir -p "$backup_dir/$(dirname "$rel")"
        cp "$f" "$backup_dir/$rel"
    done

    # Backup shell scripts (skip nested backups)
    find "$SCRIPT_DIR" -type f -name "*.sh" ! -path "*/.port_backup_*" ! -name "$SCRIPT_NAME" | while read f; do
        local rel="${f#$SCRIPT_DIR/}"
        mkdir -p "$backup_dir/$(dirname "$rel")"
        cp "$f" "$backup_dir/$rel"
    done

    echo "$backup_dir"
}

# Update compose file - ports, network name, container names, volume names
update_compose() {
    local file="$1"
    [[ ! -f "$file" ]] && return
    [[ "$file" == *"$SCRIPT_NAME"* ]] && return

    local content
    content=$(cat "$file")
    local original_content="$content"

    # Build PORT_MAP_FLAT as "orig=new orig=new ..." string
    local pm_flat=""
    for k in "${!PORT_MAP[@]}"; do
        pm_flat="${pm_flat}${k}=${PORT_MAP[$k]} "
    done

    # Update ports using service-context (couchdb0 vs couchdb1 share container port 5984)
    content=$(NEW_NETWORK="$NEW_NETWORK" PM_FLAT="$pm_flat" python3 -c '
import os, sys, re
content = sys.stdin.read()

# Parse port_map from PM_FLAT env
port_map = {}
for entry in os.environ.get("PM_FLAT", "").split():
    if "=" in entry:
        k, v = entry.split("=", 1)
        port_map[int(k)] = int(v)

# Per-service mapping: service_name (in compose) -> list of original host ports
# Container port stays the same (last segment of "X:Y")
SERVICE_PORTS = {
    "couchdb0":             [5984],
    "couchdb1":             [7984],
    "couchdb2":             [9984],
    "couchdb3":             [9984],   # not used commonly
    "ca_org1":              [7054, 17054],
    "ca_org2":              [8054, 18054],
    "ca_org3":              [11054],
    "ca_orderer":           [9054, 19054],
    "orderer.example.com":  [7050, 7053, 9443],
    "orderer2.example.com": [7055],
    "orderer3.example.com": [7057],
    "orderer4.example.com": [7059],
    "peer0.org1.example.com": [7051, 9444],
    "peer0.org2.example.com": [9051, 9445],
    "peer0.org3.example.com": [11051],
    "grafana":              [3000],
    "prometheus":           [9090],
    "node-exporter":        [9100],
    "cadvisor":             [8080],
}

# Container ports (right side) - mapping host->container
# Most are 1:1, except CouchDB instances which all use 5984 internally
CONTAINER_PORT = {
    5984: 5984, 7984: 5984, 9984: 5984,
    7054: 7054, 8054: 8054, 11054: 11054, 9054: 9054,
    17054: 17054, 18054: 18054, 19054: 19054,
    7050: 7050, 7053: 7053, 7055: 7055, 7057: 7057, 7059: 7059,
    7051: 7051, 7052: 7052, 9444: 9444,
    9051: 9051, 9052: 9052, 9445: 9445,
    9443: 9443,
    11051: 11051, 11052: 11052,
    3000: 3000, 9090: 9090, 9100: 9100, 8080: 8080,
}

lines = content.split("\n")
out = []
current_service = None
service_indent = -1
in_ports = False
ports_indent = -1
for line in lines:
    stripped = line.lstrip(" ")
    indent = len(line) - len(stripped)
    # Detect service: 2-space indent under "services:", ends with ":"
    if indent == 2 and stripped.endswith(":") and not stripped.startswith("#"):
        svc_name = stripped[:-1].strip()
        if svc_name in SERVICE_PORTS:
            current_service = svc_name
        else:
            current_service = None
        in_ports = False
    # Detect ports: section
    if current_service and re.match(r"^\s+ports:\s*$", line):
        in_ports = True
        ports_indent = indent
        out.append(line)
        continue
    if in_ports and indent <= ports_indent and stripped and not stripped.startswith("-"):
        in_ports = False
    if in_ports and re.match(r"^\s+-\s*[\"\x27]?\d+:\d+", line):
        # parse current "- HOST:CONTAINER"
        m = re.match(r"^(\s+-\s*[\"\x27]?)(\d+):(\d+)([\"\x27]?\s*)$", line)
        if m and current_service:
            prefix, host, cont, suffix = m.groups()
            cont_int = int(cont)
            # Find which orig host port this corresponds to
            # Match by container port and current service
            for orig_host in SERVICE_PORTS.get(current_service, []):
                if CONTAINER_PORT.get(orig_host) == cont_int:
                    if orig_host in port_map:
                        new_host = port_map[orig_host]
                        line = f"{prefix}{new_host}:{cont}{suffix}"
                        break
    out.append(line)
sys.stdout.write("\n".join(out))
' <<< "$content")

    # Update network name - only inside 'networks:' top-level block
    if [[ -n "$NEW_NETWORK" ]]; then
        content=$(NEW_NET="$NEW_NETWORK" python3 -c '
import os, sys
content = sys.stdin.read()
new_net = os.environ["NEW_NET"]
out = []
in_networks = False
networks_indent = -1
for line in content.split("\n"):
    stripped = line.lstrip(" ")
    indent = len(line) - len(stripped)
    if stripped.startswith("networks:") and indent == 0:
        in_networks = True
        networks_indent = 0
        out.append(line)
        continue
    if in_networks and stripped and indent == 0 and not stripped.startswith("networks:"):
        in_networks = False
    if in_networks and stripped.startswith("name:"):
        # Replace network name
        prefix_len = len(line) - len(line.lstrip())
        out.append(" " * prefix_len + "name: " + new_net)
    else:
        out.append(line)
sys.stdout.write("\n".join(out))
' <<< "$content")
    fi

    # Update container names and hostnames
    if [[ -n "$NEW_NETWORK" ]]; then
        for container in "${CONTAINERS[@]}"; do
            local container_escaped="${container//./\\.}"

            # Replace container_name and hostname regardless of existing prefix
            # Match pattern: key: "prefix_name" or key: name
            content=$(echo "$content" | sed -E "s/(container_name:[[:space:]]*[\"']?)[a-zA-Z0-9_]*${container_escaped}([\"']?)/\1${NEW_NETWORK}_${container}\2/g")
            content=$(echo "$content" | sed -E "s/(hostname:[[:space:]]*[\"']?)[a-zA-Z0-9_]*${container_escaped}([\"']?)/\1${NEW_NETWORK}_${container}\2/g")

            # If hostname missing but container_name exists, insert hostname line
            # Use python for reliable indentation-preserving insertion
            if echo "$content" | grep -qE "container_name:[[:space:]]*[\"']?${NEW_NETWORK}_${container_escaped}[\"']?"; then
                if ! echo "$content" | grep -qE "hostname:[[:space:]]*[\"']?${NEW_NETWORK}_${container_escaped}[\"']?"; then
                    content=$(NEW_NET="$NEW_NETWORK" CONTAINER="$container" python3 -c '
import os, sys, re
content = sys.stdin.read()
new_net = os.environ["NEW_NET"]
container = os.environ["CONTAINER"]
prefixed = new_net + "_" + container
pattern = re.compile(r"^(\s+)container_name:\s*[\"\x27]?" + re.escape(prefixed) + r"[\"\x27]?\s*$", re.M)
out_lines = []
lines = content.split("\n")
i = 0
while i < len(lines):
    line = lines[i]
    out_lines.append(line)
    m = pattern.match(line)
    if m:
        indent = m.group(1)
        # check next line not already hostname for this container
        nxt = lines[i+1] if i+1 < len(lines) else ""
        if "hostname:" not in nxt or prefixed not in nxt:
            out_lines.append(indent + "hostname: \"" + prefixed + "\"")
    i += 1
sys.stdout.write("\n".join(out_lines))
' <<< "$content")
                fi
            fi
        done
    fi

    if [[ "$content" != "$original_content" ]]; then
        echo "$content" > "$file"
        echo -e "  ${GREEN}Updated:${NC} ${file#$SCRIPT_DIR/}"
    fi
}

# Update shell script using SERVICE-aware substitution
# Avoids chain-corruption from number-based replacement
update_script() {
    local file="$1"
    [[ ! -f "$file" ]] && return
    [[ "$file" == *"$SCRIPT_NAME"* ]] && return

    # Build mapping: service_keyword -> new_port
    local ca_org1=${PORT_MAP[7054]}
    local ca_org2=${PORT_MAP[8054]}
    local ca_orderer=${PORT_MAP[9054]}
    local ca_org3=${PORT_MAP[11054]}
    local peer0_org1=${PORT_MAP[7051]}
    local peer0_org2=${PORT_MAP[9051]}
    local peer0_org3=${PORT_MAP[11051]}
    local orderer1=${PORT_MAP[7050]}
    local orderer1_admin=${PORT_MAP[7053]}
    local orderer2_admin=${PORT_MAP[7055]}
    local orderer3_admin=${PORT_MAP[7057]}
    local orderer4_admin=${PORT_MAP[7059]}
    local cert_ca_org1=${PORT_MAP[7054]}
    local cert_ca_org2=${PORT_MAP[8054]}
    local cert_ca_orderer=${PORT_MAP[9054]}

    local script_basename=$(basename "$file")

    local original
    original=$(cat "$file")
    local content="$original"

    # Run python script for context-aware replacement
    content=$(CA_ORG1="$ca_org1" CA_ORG2="$ca_org2" CA_ORDERER="$ca_orderer" CA_ORG3="$ca_org3" \
        PEER_ORG1="$peer0_org1" PEER_ORG2="$peer0_org2" PEER_ORG3="$peer0_org3" \
        ORDERER1="$orderer1" ORD1_ADMIN="$orderer1_admin" ORD2_ADMIN="$orderer2_admin" \
        ORD3_ADMIN="$orderer3_admin" ORD4_ADMIN="$orderer4_admin" \
        SCRIPT_BASE="$script_basename" \
        python3 -c '
import os, re, sys
content = sys.stdin.read()
e = os.environ
basename = e["SCRIPT_BASE"]

def sub(pat, repl, text):
    return re.sub(pat, repl, text)

# CA URLs - context: --caname ca-XXX
content = sub(r"localhost:\d+([^\n]*--caname ca-org1\b)", "localhost:" + e["CA_ORG1"] + r"\1", content)
content = sub(r"localhost:\d+([^\n]*--caname ca-org2\b)", "localhost:" + e["CA_ORG2"] + r"\1", content)
content = sub(r"localhost:\d+([^\n]*--caname ca-orderer\b)", "localhost:" + e["CA_ORDERER"] + r"\1", content)
content = sub(r"localhost:\d+([^\n]*--caname ca-org3\b)", "localhost:" + e["CA_ORG3"] + r"\1", content)

# Peer addresses - context: --peerAddresses paired with org cert files
# In ccutils.sh and similar: --peerAddresses localhost:PORT --tlsRootCertFiles $PEER0_ORG1_CA
content = sub(r"--peerAddresses localhost:\d+(\s+--tlsRootCertFiles[^\n]*ORG1_CA)", "--peerAddresses localhost:" + e["PEER_ORG1"] + r"\1", content)
content = sub(r"--peerAddresses localhost:\d+(\s+--tlsRootCertFiles[^\n]*ORG2_CA)", "--peerAddresses localhost:" + e["PEER_ORG2"] + r"\1", content)
content = sub(r"--peerAddresses localhost:\d+(\s+--tlsRootCertFiles[^\n]*ORG3_CA)", "--peerAddresses localhost:" + e["PEER_ORG3"] + r"\1", content)

# Orderer endpoint: -o localhost:PORT (regular orderer port 7050, not admin)
# Match anywhere in line that has -o localhost:PORT followed by --ordererTLSHostname
content = sub(r"(-o )localhost:\d+(\s+--ordererTLSHostnameOverride)", r"\1localhost:" + e["ORDERER1"] + r"\2", content)

# Orderer admin: osnadmin channel join -o localhost:PORT (per orderer script)
if "orderer.sh" == basename:
    content = sub(r"(osnadmin channel join[^\n]*-o )localhost:\d+", r"\1localhost:" + e["ORD1_ADMIN"], content)
elif "orderer2.sh" == basename:
    content = sub(r"(osnadmin channel join[^\n]*-o )localhost:\d+", r"\1localhost:" + e["ORD2_ADMIN"], content)
elif "orderer3.sh" == basename:
    content = sub(r"(osnadmin channel join[^\n]*-o )localhost:\d+", r"\1localhost:" + e["ORD3_ADMIN"], content)
elif "orderer4.sh" == basename:
    content = sub(r"(osnadmin channel join[^\n]*-o )localhost:\d+", r"\1localhost:" + e["ORD4_ADMIN"], content)

# CORE_PEER_ADDRESS in env scripts - org-aware via if-block context
# Use stateful pass: track which org branch we are inside
out_lines = []
current_org = 0
for line in content.split("\n"):
    m = re.search(r"USING_ORG -eq (\d+)", line)
    if not m:
        m = re.search(r"ORG -eq (\d+)", line)
    if m:
        current_org = int(m.group(1))
    # also detect setOrgEnv style: if [ $ORG -eq N ]
    m2 = re.match(r"\s*if\s*\[\s*\$ORG\s*=\s*\"?(\d+)\"?\s*\]", line)
    if m2:
        current_org = int(m2.group(1))
    if "CORE_PEER_ADDRESS=localhost:" in line:
        port_map = {1: e["PEER_ORG1"], 2: e["PEER_ORG2"], 3: e["PEER_ORG3"]}
        if current_org in port_map:
            line = re.sub(r"localhost:\d+", "localhost:" + port_map[current_org], line)
    out_lines.append(line)
content = "\n".join(out_lines)

# Certificate filenames: localhost-PORT- pattern
content = sub(r"localhost-\d+-ca-org1", "localhost-" + e["CA_ORG1"] + "-ca-org1", content)
content = sub(r"localhost-\d+-ca-org2", "localhost-" + e["CA_ORG2"] + "-ca-org2", content)
content = sub(r"localhost-\d+-ca-orderer", "localhost-" + e["CA_ORDERER"] + "-ca-orderer", content)
content = sub(r"localhost-\d+-ca-org3", "localhost-" + e["CA_ORG3"] + "-ca-org3", content)

sys.stdout.write(content)
' <<< "$content")

    # Update container name references in scripts
    if [[ -n "$NEW_NETWORK" ]]; then
        for container in "${CONTAINERS[@]}"; do
            if echo "$content" | grep -qE "(docker|CONTAINER_CLI).*[[:space:]]${container}([[:space:]]|\$)"; then
                content=$(echo "$content" | sed -E "s/([[:space:]])${container}([[:space:]]|\$)/\1${NEW_NETWORK}_${container}\2/g")
            fi
        done
    fi

    if [[ "$content" != "$original" ]]; then
        echo "$content" > "$file"
        echo -e "  ${GREEN}Updated:${NC} ${file#$SCRIPT_DIR/}"
    fi
}

# Update network.sh clearContainers function to only affect this network's containers
update_network_sh() {
    local file="$SCRIPT_DIR/network.sh"
    [[ ! -f "$file" ]] && return

    if [[ -n "$NEW_NETWORK" ]]; then
        # Update COMPOSE_PROJECT_NAME export near the top of the script
        if grep -q "export COMPOSE_PROJECT_NAME=" "$file"; then
            sed -i -E "s/(export COMPOSE_PROJECT_NAME=)[^[:space:]]*/\1${NEW_NETWORK}/g" "$file"
            echo -e "  ${GREEN}Updated:${NC} network.sh (updated COMPOSE_PROJECT_NAME=${NEW_NETWORK})"
        else
            # Fallback: insert after FABRIC_CFG_PATH export
            sed -i "/export FABRIC_CFG_PATH/a export COMPOSE_PROJECT_NAME=${NEW_NETWORK}" "$file"
            echo -e "  ${GREEN}Updated:${NC} network.sh (added COMPOSE_PROJECT_NAME=${NEW_NETWORK})"
        fi

        # Update clearContainers to filter by network-prefixed container names
        if grep -q 'label=service=hyperledger-fabric' "$file"; then
            # Add network name filter to container removal
            sed -i "s/filter label=service=hyperledger-fabric/filter name=${NEW_NETWORK}_/g" "$file"
            echo -e "  ${GREEN}Updated:${NC} network.sh (clearContainers now filters by ${NEW_NETWORK}_)"
        fi

        # Update the dev-peer filter to also include network prefix
        if grep -q "filter name='dev-peer" "$file"; then
            sed -i "s/filter name='dev-peer/filter name='${NEW_NETWORK}_dev-peer/g" "$file"
        fi

        # Update volume removal command - change docker_ prefix to new network prefix
        # This line: ${CONTAINER_CLI} volume rm docker_orderer.example.com docker_peer0.org1.example.com docker_peer0.org2.example.com
        if grep -q 'volume rm docker_orderer\.example\.com' "$file"; then
            sed -i "s/volume rm docker_/volume rm ${NEW_NETWORK}_/g" "$file"
            echo -e "  ${GREEN}Updated:${NC} network.sh (volume removal now uses ${NEW_NETWORK}_ prefix)"
        fi

        # Also handle case where it might already have a different prefix (for re-runs)
        # Match pattern: volume rm SOMETHING_orderer.example.com
        if grep -qE 'volume rm [a-zA-Z0-9_]+_orderer\.example\.com' "$file"; then
            sed -i -E "s/volume rm [a-zA-Z0-9_]+_orderer\.example\.com [a-zA-Z0-9_]+_peer0\.org1\.example\.com [a-zA-Z0-9_]+_peer0\.org2\.example\.com/volume rm ${NEW_NETWORK}_orderer.example.com ${NEW_NETWORK}_peer0.org1.example.com ${NEW_NETWORK}_peer0.org2.example.com/g" "$file"
        fi
    fi
}

# Print summary table
print_summary() {
    echo ""
    echo -e "${BLUE}╔══════════════════════════════════════════════════════════════╗${NC}"
    echo -e "${BLUE}║              PORT & CONTAINER MAPPING SUMMARY                ║${NC}"
    echo -e "${BLUE}╠═══════════════════════════════════════════════════════════════╣${NC}"
    echo -e "${BLUE}║${NC} Network: ${OLD_NETWORK} -> ${GREEN}${NEW_NETWORK}${NC}"
    echo -e "${BLUE}╠═══════════════════════════════╦═══════════╦═══════════╦═════╣${NC}"
    printf "${BLUE}║${NC} %-29s ${BLUE}║${NC} %-9s ${BLUE}║${NC} %-9s ${BLUE}║${NC} %-3s ${BLUE}║${NC}\n" "Service" "Old Port" "New Port" "OK"
    echo -e "${BLUE}╠═══════════════════════════════╬═══════════╬═══════════╬═════╣${NC}"

    for orig in $(echo "${!PORT_MAP[@]}" | tr ' ' '\n' | sort -n); do
        local new=${PORT_MAP[$orig]}
        local desc="${PORTS[$orig]}"
        printf "${BLUE}║${NC} %-29s ${BLUE}║${NC} %-9s ${BLUE}║${NC} %-9s ${BLUE}║${NC} ${GREEN}%-3s${NC} ${BLUE}║${NC}\n" \
            "$desc" "$orig" "$new" "✓"
    done

    echo -e "${BLUE}╠═══════════════════════════════╩═══════════╩═══════════╩═════╣${NC}"
    echo -e "${BLUE}║${NC} Container Prefix: ${GREEN}${NEW_NETWORK}_${NC}"
    echo -e "${BLUE}║${NC} COMPOSE_PROJECT_NAME: ${GREEN}${NEW_NETWORK}${NC}"
    echo -e "${BLUE}╚══════════════════════════════════════════════════════════════╝${NC}"
}

# Usage
usage() {
    cat << EOF
Usage: $0 -n NETWORK_NAME [OPTIONS]

OPTIONS:
    -n, --network NAME      New network name (required)
    -s, --start-port PORT   Starting port (default: 20000)
    -c, --compose-only      Only update compose files (WARNING: scripts won't work)
    -r, --restore           Restore from backup
    -h, --help              Show help

EXAMPLES:
    $0 -n blocinfra
    $0 -n blocinfra -s 25000
    $0 -r

This script allows multiple Fabric networks to run simultaneously by:
  - Changing external ports to avoid conflicts
  - Prefixing container names with network name
  - Prefixing volume names with network name
  - Updating clearContainers to only affect this network
EOF
}

# Restore function
restore() {
    local backups=($(ls -d "$SCRIPT_DIR"/.port_backup_* 2>/dev/null | sort -r))

    if [[ ${#backups[@]} -eq 0 ]]; then
        echo -e "${RED}No backups found${NC}"
        exit 1
    fi

    echo "Available backups:"
    for i in "${!backups[@]}"; do
        echo "  $((i+1)). ${backups[$i]##*/}"
    done

    read -p "Select (1-${#backups[@]}): " sel
    local backup="${backups[$((sel-1))]}"

    echo -e "${YELLOW}Restoring from ${backup}...${NC}"
    cp -r "$backup"/* "$SCRIPT_DIR/"
    echo -e "${GREEN}Restore complete${NC}"
}

# Main
main() {
    while [[ $# -gt 0 ]]; do
        case $1 in
            -n|--network) NEW_NETWORK="$2"; shift 2 ;;
            -s|--start-port) START_PORT="$2"; shift 2 ;;
            -c|--compose-only) COMPOSE_ONLY=true; shift ;;
            -r|--restore) restore; exit 0 ;;
            -h|--help) usage; exit 0 ;;
            *) echo "Unknown: $1"; usage; exit 1 ;;
        esac
    done

    if [[ -z "$NEW_NETWORK" ]]; then
        echo -e "${RED}Network name required (-n)${NC}"
        usage
        exit 1
    fi

    echo -e "${BLUE}============================================${NC}"
    echo -e "${BLUE}   Blocinfra Port Manager v5.0${NC}"
    echo -e "${BLUE}   Multi-Network Support${NC}"
    echo -e "${BLUE}============================================${NC}"
    echo ""

    load_previous_state
    load_previous_network
    build_mappings
    create_backup

    echo ""
    echo -e "${YELLOW}Updating compose files (ports, containers, volumes)...${NC}"
    while IFS= read -r f; do
        update_compose "$f"
    done < <(find "$SCRIPT_DIR" -type f \( -name "*.yaml" -o -name "*.yml" \) ! -path "*/.port_backup_*" | grep -E "(compose|docker)")

    if [[ "$COMPOSE_ONLY" == "false" ]]; then
        echo ""
        echo -e "${YELLOW}Updating shell scripts...${NC}"
        while IFS= read -r f; do
            update_script "$f"
        done < <(find "$SCRIPT_DIR" -type f -name "*.sh" ! -path "*/.port_backup_*")

        echo ""
        echo -e "${YELLOW}Updating network.sh clearContainers...${NC}"
        update_network_sh
    else
        echo ""
        echo -e "${RED}WARNING: --compose-only used. Scripts still reference old values!${NC}"
        echo -e "${RED}         The network may not work correctly.${NC}"
    fi

    save_state
    print_summary

    echo ""
    echo -e "${GREEN}Done! To restore: $0 -r${NC}"
    echo -e "${YELLOW}Note: Run './network.sh down' before starting with new configuration${NC}"
}

main "$@"

