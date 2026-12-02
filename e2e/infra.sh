#!/usr/bin/env bash
# IDIF e2e infrastructure.
#
# Full mode (default) runs the real stack:
#   postgres + minio        ../dai/deploy/compose-base.yml
#   L1-SOCIAL (:10091)      built from ../blockchain/l1-social-server (the
#                           same Dockerfile image the chain deploy uses). The
#                           SOCIAL genesis bootstrap funds the staked validator
#                           and a separate relay key; the validator is activated
#                           before the tests. Override ../blockchain with
#                           BLOCKCHAIN_DIR.
#   ../dai/scripts/dev.sh   auth :8101 · gateway :8102 · indexer :8103 ·
#                           feed :8104 · dai :8106 · kyc :8107
#
# The IDIF backend anchors accepted records on L1-SOCIAL in full mode
# (IDIF_CHAIN_ANCHOR=1). Set IDIF_CHAIN_ANCHOR=0 to run the app without a
# relay, L1_SOCIAL_REBUILD=1 to rebuild the chain jar from source, or
# IDIF_RESET=0 to keep the E2E IDIF database between runs (default: reset it so
# chain anchoring starts from a known-empty queue). L1_SOCIAL_RESET=0 keeps the
# disposable chain between runs; the default resets `social_e2e` for a clean
# genesis/finality run. Shared `payment`, `dai` and developer IDIF data are
# never dropped.
#
# Minimal "dai" mode starts only postgres + minio and the TypeScript services
# (auth/gateway/indexer/feed/dai/kyc). It skips L1-SOCIAL, l1-order and the
# Bluesky ingester, which is enough for auth, profiles, people, notifications,
# feed reads and dai tasks. Publish/balance/settlement need the chain and are
# not part of this mode.
#
# Usage: ./e2e/infra.sh [up|down|status] [--minimal|--dai]
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DAI_DIR="${DAI_DIR:-$(cd "$ROOT/../dai" 2>/dev/null && pwd || true)}"
BLOCKCHAIN_DIR="${BLOCKCHAIN_DIR:-$(cd "$ROOT/../blockchain" 2>/dev/null && pwd || true)}"
WEB_ORIGIN="${WEB_ORIGIN:-http://127.0.0.1:19006,http://localhost:19006}"
IDIF_PORT="${IDIF_PORT:-8110}"
L1_PORT="${L1_PORT:-10091}"
# Dedicated E2E databases. Never reuse `payment` or the developer's `dai`
# database: resetting a test run must not erase shared local data.
E2E_SOCIAL_DB="${E2E_SOCIAL_DB:-social_e2e}"
# Keep the manual-confirmation backend on its own database so dropping/reset
# it cannot disturb the main 8110 backend running beside it.
E2E_IDIF_DB="${E2E_IDIF_DB:-$([ "$IDIF_PORT" = "8110" ] && echo idif_e2e || echo "idif_e2e_$IDIF_PORT")}"
L1_SOCIAL_IMAGE="${L1_SOCIAL_IMAGE:-ghcr.io/bigt-ai-platform/l1-social-server}"
L1_SOCIAL_TAG="${L1_SOCIAL_TAG:-idif-e2e}"
# Local E2E keys only. The validator key is staked; the relay key is a
# separate genesis-funded service key so staking never strands the relay UTXO.
POS_VALIDATOR_KEY="${POS_VALIDATOR_KEY:-7d89ee25b991598775c2c45470b0a51b7d051fda97620db6259c1af8baf0599c}"
RELAY_KEY_HEX="${RELAY_KEY_HEX:-$(printf '02%.0s' $(seq 1 32))}"
# Number of bootstrap UTXOs for the relay key (each tx selects one; change
# confirms on the next block, so a small pool absorbs E2E bursts).
L1_RELAY_OUTPUTS="${L1_RELAY_OUTPUTS:-8}"
# Rebuild the disposable SOCIAL chain for a deterministic finality run. Set to
# 0 to keep the chain between E2E runs.
L1_SOCIAL_RESET="${L1_SOCIAL_RESET:-1}"
MODE="full"
CMD="up"

for arg in "$@"; do
  case "$arg" in
    --minimal|--dai) MODE="minimal" ;;
    up|down|clean|status)  CMD="$arg" ;;
    -h|--help)
      sed -n '2,/^set -euo/p' "$0" | sed '$d'
      exit 0
      ;;
    *)
      echo "usage: $0 [up|down|clean|status] [--minimal|--dai]" >&2
      exit 1
      ;;
  esac
done

GREEN='\033[0;32m'; RED='\033[0;31m'; YELLOW='\033[1;33m'; NC='\033[0m'
log()  { echo -e "${GREEN}[OK]${NC} $1"; }
fail() { echo -e "${RED}[FAIL]${NC} $1"; exit 1; }
info() { echo -e "${YELLOW}[INFO]${NC} $1"; }

# Refuse to drop anything that is not one of the runner's disposable test
# databases, even when the name comes from an override.
validate_e2e_db_name() { # name
  case "$1" in
    social_e2e|social_e2e_[0-9]*|idif_e2e|idif_e2e_[0-9]*) ;;
    *) fail "refusing to reset non-E2E database: $1" ;;
  esac
}

port_in_use() { # port
  fuser -s "$1/tcp" 2>/dev/null
}

[ -n "$DAI_DIR" ] && [ -d "$DAI_DIR" ] || fail "dai repo not found at ${DAI_DIR:-../dai} (set DAI_DIR)"

wait_http() { # name url timeout_s
  local i=0
  while [ "$i" -lt "$3" ]; do
    if curl -sf --max-time 2 "$2" >/dev/null 2>&1; then
      log "$1"
      return 0
    fi
    sleep 2
    i=$((i + 2))
  done
  return 1
}

start_data_services() {
  info "Starting postgres + minio from ../dai/deploy/compose-base.yml..."
  (cd "$DAI_DIR" && docker compose -f deploy/compose-base.yml up -d postgres minio)
  local i=0
  while [ "$i" -lt 30 ]; do
    docker exec deploy-postgres-1 pg_isready -U dai >/dev/null 2>&1 && break
    sleep 1
    i=$((i + 1))
  done
  ensure_db "$E2E_SOCIAL_DB"
  ensure_db "$E2E_IDIF_DB"
  # dai's payment verifier uses this database; never reset it from E2E.
  ensure_db payment
}

ensure_db() { # name
  local name="$1"
  [[ "$name" =~ ^[a-z_][a-z0-9_]*$ ]] || fail "invalid database name: $name"
  local exists
  exists="$(docker exec deploy-postgres-1 psql -U dai -d dai -tAc \
    "SELECT 1 FROM pg_database WHERE datname='$name'" 2>/dev/null || true)"
  if [ "$exists" != "1" ]; then
    docker exec deploy-postgres-1 psql -U dai -d dai \
      -c "CREATE DATABASE \"$name\";" >/dev/null 2>&1 || true
  fi
}

# Build the L1-SOCIAL image from ../blockchain (the chain deploy source), not
# the stale prebuilt registry tag. The jar is reused unless it is missing, older
# than the chain sources, or L1_SOCIAL_REBUILD=1.
build_l1_social_image() {
  [ -n "$BLOCKCHAIN_DIR" ] && [ -d "$BLOCKCHAIN_DIR/l1-social-server" ] \
    || fail "blockchain repo not found at ${BLOCKCHAIN_DIR:-../blockchain} (set BLOCKCHAIN_DIR)"
  local jar
  jar="$(ls "$BLOCKCHAIN_DIR"/l1-social-server/target/l1-social-server-*.jar 2>/dev/null | head -1)"
  local rebuild="${L1_SOCIAL_REBUILD:-0}"
  if [ -n "$jar" ] && [ "$rebuild" != "1" ]; then
    if find "$BLOCKCHAIN_DIR/l1-social-server/src" \
        "$BLOCKCHAIN_DIR/bigt-ai-servercore/src" \
        "$BLOCKCHAIN_DIR/bigt-ai-core/src" \
        -type f -newer "$jar" -print -quit 2>/dev/null | grep -q .; then
      rebuild=1
    fi
  fi
  if [ -z "$jar" ] || [ "$rebuild" = "1" ]; then
    info "Building l1-social-server from ../blockchain sources..."
    if [ -x /home/jcui/.local/java-25/bin/java ]; then
      export JAVA_HOME=/home/jcui/.local/java-25
      export PATH="$JAVA_HOME/bin:$PATH"
    fi
    (cd "$BLOCKCHAIN_DIR" && mvn -q -Dmaven.test.skip=true -Dmaven.jar.forceCreation=true \
      -pl l1-social-server -am package) \
      || fail "l1-social-server maven build failed"
    jar="$(ls "$BLOCKCHAIN_DIR"/l1-social-server/target/l1-social-server-*.jar 2>/dev/null | head -1)"
    [ -n "$jar" ] || fail "l1-social-server jar missing after build"
  fi
  # Reuse the image when the jar has not changed since it was built (keeps
  # offline runs working and avoids a registry metadata call per E2E run).
  if [ "${L1_SOCIAL_REBUILD:-0}" != "1" ] \
      && docker image inspect "$L1_SOCIAL_IMAGE:$L1_SOCIAL_TAG" >/dev/null 2>&1; then
    local image_epoch jar_epoch
    image_epoch="$(date -d "$(docker inspect -f '{{.Created}}' "$L1_SOCIAL_IMAGE:$L1_SOCIAL_TAG")" +%s 2>/dev/null || echo 0)"
    jar_epoch="$(stat -c %Y "$jar" 2>/dev/null || echo 0)"
    if [ "${image_epoch:-0}" -ge "${jar_epoch:-0}" ]; then
      log "$L1_SOCIAL_IMAGE:$L1_SOCIAL_TAG is current"
      return 0
    fi
  fi
  info "Building $L1_SOCIAL_IMAGE:$L1_SOCIAL_TAG from $(basename "$jar")..."
  docker build --pull=false -t "$L1_SOCIAL_IMAGE:$L1_SOCIAL_TAG" \
    -f "$BLOCKCHAIN_DIR/l1-social-server/Dockerfile" \
    "$BLOCKCHAIN_DIR/l1-social-server" >/dev/null \
    || fail "l1-social-server image build failed"
}

# Read the validator key's prefixed PQ pubkey and hash160. The SOCIAL genesis
# bootstrap accepts only prefixed pubkeys (it no longer mints the L0 CSV on
# SOCIAL), and the relay uses the matching private key.
validator_pub() {
  (
    cd "$ROOT/idif-backend"
    POS_VALIDATOR_KEY="$POS_VALIDATOR_KEY" RELAY_KEY_HEX="$RELAY_KEY_HEX" \
      node --experimental-strip-types --input-type=module -e "
      import { PQKey } from 'bigt-ai-ts/dist/net/bigt-ai/crypto/pq/PQKey.js';
      import { Utils } from 'bigt-ai-ts/dist/net/bigt-ai/core/Utils.js';
      const key = PQKey.fromPrivateKeyHex(process.env.POS_VALIDATOR_KEY);
      const relay = PQKey.fromPrivateKeyHex(process.env.RELAY_KEY_HEX);
      process.stdout.write(JSON.stringify({
        pub: Utils.HEX.encode(key.getPublicKeyBytes()),
        pubB64: Buffer.from(key.getPublicKeyBytes()).toString('base64'),
        pkh: Utils.HEX.encode(key.getPubKeyHash()),
        relayPub: Utils.HEX.encode(relay.getPublicKeyBytes()),
        relayPkh: Utils.HEX.encode(relay.getPubKeyHash()),
      }));
    "
  )
}

chain_output_count() { # pkh
  docker exec deploy-postgres-1 psql -U dai -d "$E2E_SOCIAL_DB" -tAc \
    "SELECT count(*) FROM outputs WHERE encode(scriptbytes,'hex') LIKE '%$1%'" \
    2>/dev/null || echo 0
}

chain_blocks() {
  docker exec deploy-postgres-1 psql -U dai -d "$E2E_SOCIAL_DB" -tAc \
    'SELECT count(*) FROM blocks' 2>/dev/null || echo 0
}

chain_confirmed_blocks() {
  docker exec deploy-postgres-1 psql -U dai -d "$E2E_SOCIAL_DB" -tAc \
    'SELECT count(*) FROM blocks WHERE confirmed=true AND height >= 1' \
    2>/dev/null || echo 0
}

reset_social_db() {
  validate_e2e_db_name "$E2E_SOCIAL_DB"
  info "Resetting the disposable SOCIAL chain database ($E2E_SOCIAL_DB)..."
  (cd "$DAI_DIR" && docker compose -f deploy/compose-base.yml rm -sf social) >/dev/null 2>&1 || true
  docker exec deploy-postgres-1 psql -U dai -d dai \
    -c "DROP DATABASE IF EXISTS \"$E2E_SOCIAL_DB\" WITH (FORCE);" >/dev/null 2>&1 || true
  docker exec deploy-postgres-1 psql -U dai -d dai \
    -c "CREATE DATABASE \"$E2E_SOCIAL_DB\";" >/dev/null 2>&1 || true
}

start_social_container() { # bootstrapPubCsv validatorPub
  local override=/tmp/opencode/idif-social-compose.yml
  {
    echo 'services:'
    echo '  social:'
    echo '    environment:'
    echo "      DB_NAME: \"$E2E_SOCIAL_DB\""
    echo '      BIGT_AI_GENESIS_CSV: ""'
    echo "      BIGT_AI_GENESIS_L1_BOOTSTRAP_PUB: \"$1\""
    echo '      BIGT_AI_GENESIS_L1_BOOTSTRAP_SAT: "1000000000000"'
    # A fresh PoS chain needs a bootstrap validator in genesis to author the
    # first beacon. Must match the staked validator key below.
    echo "      GENESIS_VALIDATORS: \"$2:32000000000\""
    echo '      REQUESTER: ""'
  } >"$override"
  (cd "$DAI_DIR" && BIGT_AI_TAG="$L1_SOCIAL_TAG" docker compose \
    -f deploy/compose-base.yml -f "$override" up -d --force-recreate social) \
    || fail "L1-SOCIAL container failed to start"
}

wait_chain() {
  local i=0
  while [ "$i" -lt 300 ]; do
    if curl -s -o /dev/null -w '%{http_code}' --max-time 2 \
      -X POST "http://127.0.0.1:$L1_PORT/getTip" \
      -H 'content-type: application/json' -d '{}' 2>/dev/null | grep -qE '^(200|400|405)$'; then
      return 0
    fi
    sleep 2
    i=$((i + 2))
  done
  return 1
}

# Stake + activate the genesis-funded validator; without an active proposer the
# chain never confirms change outputs and the relay runs out of spendable UTXOs.
stake_validator() { # pub pubB64
  local pub="$1" pub_b64="$2" deadline=$((SECONDS + 180))
  local vals dep act blocks
  vals="$(curl -s --max-time 3 -X POST "http://127.0.0.1:$L1_PORT/getValidators" \
    -H 'content-type: application/json' -d '{}' 2>/dev/null || true)"
  if printf '%s' "$vals" | grep -qF "$pub_b64"; then
    log "L1-SOCIAL validator already active"
    return 0
  fi

  # Wait for the confirmed genesis before the first deposit.
  while [ "$SECONDS" -lt "$deadline" ]; do
    blocks="$(chain_blocks)"
    [ "${blocks:-0}" -ge 1 ] && break
    sleep 2
  done

  info "Staking the L1-SOCIAL genesis validator..."
  dep="$(curl -s --max-time 10 -X POST "http://127.0.0.1:$L1_PORT/stakeDeposit" \
    -H 'content-type: application/json' \
    -d "{\"pubkey\":\"$pub\",\"amount\":\"32000000\"}" 2>/dev/null || true)"
  if ! printf '%s' "$dep" | grep -q '"errorcode" : 0'; then
    info "stakeDeposit rejected: $(printf '%s' "$dep" | tr -d '\n' | head -c 160)"
    return 1
  fi

  # Activate immediately: the first block cannot confirm until a proposer is
  # active, so waiting for the stake block first would deadlock.
  act="$(curl -s --max-time 10 -X POST "http://127.0.0.1:$L1_PORT/activateValidator" \
    -H 'content-type: application/json' \
    -d "{\"pubkey\":\"$pub\",\"epoch\":0}" 2>/dev/null || true)"
  if ! printf '%s' "$act" | grep -q '"errorcode" : 0'; then
    info "activateValidator rejected: $(printf '%s' "$act" | tr -d '\n' | head -c 160)"
    return 1
  fi

  while [ "$SECONDS" -lt "$deadline" ]; do
    vals="$(curl -s --max-time 3 -X POST "http://127.0.0.1:$L1_PORT/getValidators" \
      -H 'content-type: application/json' -d '{}' 2>/dev/null || true)"
    if printf '%s' "$vals" | grep -qF "$pub_b64"; then
      break
    fi
    sleep 3
  done
  if ! printf '%s' "$vals" | grep -qF "$pub_b64"; then
    info "validator did not activate before the deadline"
    return 1
  fi

  # Do not start the relay until a block beyond genesis is confirmed.
  deadline=$((SECONDS + 120))
  while [ "$SECONDS" -lt "$deadline" ]; do
    [ "$(chain_confirmed_blocks)" -ge 1 ] && break
    sleep 2
  done
  if [ "$(chain_confirmed_blocks)" -lt 1 ]; then
    info "chain did not confirm a block beyond genesis"
    return 1
  fi
  log "L1-SOCIAL validator active"
  return 0
}

start_l1_social() {
  build_l1_social_image
  local ident pub pub_b64 relay_pub relay_pkh bootstrap
  ident="$(validator_pub)" || fail "could not derive the validator/relay pubkeys"
  pub="$(node -e 'process.stdout.write(JSON.parse(process.argv[1]).pub)' "$ident")"
  pub_b64="$(node -e 'process.stdout.write(JSON.parse(process.argv[1]).pubB64)' "$ident")"
  relay_pub="$(node -e 'process.stdout.write(JSON.parse(process.argv[1]).relayPub)' "$ident")"
  relay_pkh="$(node -e 'process.stdout.write(JSON.parse(process.argv[1]).relayPkh)' "$ident")"
  [ -n "$pub" ] && [ -n "$relay_pub" ] || fail "empty validator/relay pubkey"
  bootstrap="$pub"
  local n=0
  while [ "$n" -lt "${L1_RELAY_OUTPUTS:-8}" ]; do
    bootstrap="$bootstrap,$relay_pub"
    n=$((n + 1))
  done

  info "Starting L1-SOCIAL ($L1_SOCIAL_TAG) on :$L1_PORT..."
  if [ "${L1_SOCIAL_RESET:-1}" = "1" ]; then
    reset_social_db
  fi
  start_social_container "$bootstrap" "$pub"
  wait_chain || fail "L1-SOCIAL did not start (docker logs deploy-social-1)"
  local i=0
  while [ "$i" -lt 60 ] && [ "$(chain_blocks)" -lt 1 ]; do
    sleep 2
    i=$((i + 2))
  done

  # A fresh database creates the bootstrap outputs; a database left behind by
  # an older CSV-genesis image has none, so recreate it once and restart.
  if [ "${L1_SOCIAL_RESET:-1}" != "1" ] && [ "$(chain_output_count "$relay_pkh")" -lt 1 ]; then
    reset_social_db
    start_social_container "$bootstrap" "$pub"
    wait_chain || fail "L1-SOCIAL did not start after reset (docker logs deploy-social-1)"
    i=0
    while [ "$i" -lt 60 ] && [ "$(chain_blocks)" -lt 1 ]; do
      sleep 2
      i=$((i + 2))
    done
  fi
  if ! stake_validator "$pub" "$pub_b64"; then
    info "L1-SOCIAL bootstrap stalled — resetting the disposable chain once"
    reset_social_db
    start_social_container "$bootstrap" "$pub"
    wait_chain || fail "L1-SOCIAL did not start after reset (docker logs deploy-social-1)"
    stake_validator "$pub" "$pub_b64" || fail "L1-SOCIAL validator did not activate"
  fi
  log "L1-SOCIAL :$L1_PORT"
}

reset_idif_db() {
  [ "${IDIF_RESET:-1}" = "1" ] || return 0
  validate_e2e_db_name "$E2E_IDIF_DB"
  info "Resetting the E2E IDIF database ($E2E_IDIF_DB)..."
  docker exec deploy-postgres-1 psql -U dai -d dai \
    -c "DROP DATABASE IF EXISTS \"$E2E_IDIF_DB\" WITH (FORCE);" >/dev/null 2>&1 || true
  docker exec deploy-postgres-1 psql -U dai -d dai \
    -c "CREATE DATABASE \"$E2E_IDIF_DB\";" >/dev/null 2>&1 || true
}

start_idif_backend() {
  info "Starting idif-backend on :$IDIF_PORT..."
  # Stop only a backend this runner owns. Never kill an arbitrary listener on
  # the port; fail instead so shared local processes are not destroyed.
  stop_idif_backend
  if port_in_use "$IDIF_PORT"; then
    fail "port $IDIF_PORT is in use by an unmanaged process (stop it or set IDIF_PORT)"
  fi
  local pid_file="/tmp/opencode/idif-backend-$IDIF_PORT.pid"
  local log_file=/tmp/opencode/idif-backend.log
  [ "$IDIF_PORT" != "8110" ] && log_file="/tmp/opencode/idif-backend-$IDIF_PORT.log"
  ensure_db "$E2E_IDIF_DB"
  reset_idif_db
  if [ ! -d "$ROOT/idif-backend/node_modules/fastify" ]; then
    (cd "$ROOT/idif-backend" && npm install --silent) || fail "idif-backend npm install"
  fi
  local chain_anchor=0 chain_url="" chain_key=""
  if [ "$MODE" = "full" ] && [ "${IDIF_CHAIN_ANCHOR:-1}" = "1" ]; then
    chain_anchor=1
    chain_url="${BIGT_AI_L1_URL:-http://127.0.0.1:$L1_PORT}"
    chain_key="${IDIF_ANCHOR_KEY_HEX:-$RELAY_KEY_HEX}"
  fi
  (
    cd "$ROOT/idif-backend"
    POSTGRES_URL="${POSTGRES_URL:-postgres://dai:dai@localhost:7432/$E2E_IDIF_DB}" \
      AUTH_SECRET="${AUTH_SECRET:-dev-secret}" \
      CORS_ORIGIN="$WEB_ORIGIN" \
      KYC_DEV_COMPLETE="${KYC_DEV_COMPLETE:-1}" \
      BILLING_DEV_VERIFY="${BILLING_DEV_VERIFY:-1}" \
      IDIF_AUTO_CONFIRM="${IDIF_AUTO_CONFIRM:-1}" \
      IDIF_CONFIRM_TOKEN="${IDIF_CONFIRM_TOKEN:-local-dev-idif-confirm}" \
      IDIF_CHAIN_ANCHOR="$chain_anchor" \
      BIGT_AI_L1_URL="$chain_url" \
      IDIF_CHAIN_PARAMS="${IDIF_CHAIN_PARAMS:-test}" \
      IDIF_ANCHOR_KEY_HEX="$chain_key" \
      PORT="$IDIF_PORT" \
      nohup node --experimental-strip-types src/server.ts \
      >"$log_file" 2>&1 &
    echo $! >"$pid_file"
  )
  wait_http "idif :$IDIF_PORT" "http://127.0.0.1:$IDIF_PORT/healthz" 60 \
    || fail "idif-backend did not start (see $log_file)"
}

stop_idif_backend() {
  local pid_file="/tmp/opencode/idif-backend-$IDIF_PORT.pid"
  # Migrate the pre-port-specific pid file once (8110 only).
  if [ "$IDIF_PORT" = "8110" ] && [ -f /tmp/opencode/idif-backend.pid ]; then
    local legacy
    legacy="$(cat /tmp/opencode/idif-backend.pid 2>/dev/null || true)"
    [ -n "$legacy" ] && kill "$legacy" 2>/dev/null || true
    rm -f /tmp/opencode/idif-backend.pid
  fi
  if [ -f "$pid_file" ]; then
    local pid
    pid="$(cat "$pid_file" 2>/dev/null || true)"
    if [ -n "$pid" ] && kill -0 "$pid" 2>/dev/null; then
      kill "$pid" 2>/dev/null || true
      local i=0
      while [ "$i" -lt 20 ] && kill -0 "$pid" 2>/dev/null; do
        sleep 0.5
        i=$((i + 1))
      done
    fi
    rm -f "$pid_file"
  fi
}

do_up_full() {
  start_data_services
  start_l1_social
  do_up_services
}

do_up_dai() {
  info "Starting the dai-only minimum (no L1-SOCIAL, no Bluesky ingester)..."
  start_data_services
  do_up_services
}

do_up_services() {
  info "Starting dai TypeScript services with CORS for the e2e web origin..."
  if [ "$MODE" = "minimal" ]; then
    (cd "$DAI_DIR" && CORS_ORIGIN="$WEB_ORIGIN" BSKYFEED=0 ./scripts/dev.sh)
  else
    (cd "$DAI_DIR" && CORS_ORIGIN="$WEB_ORIGIN" ./scripts/dev.sh)
  fi

  start_idif_backend

  info "Waiting for service health..."
  wait_http "auth :8101"     "http://127.0.0.1:8101/healthz" 90 || fail "auth :8101"
  wait_http "gateway :8102"  "http://127.0.0.1:8102/healthz" 90 || fail "gateway :8102"
  wait_http "indexer :8103"  "http://127.0.0.1:8103/healthz" 90 || fail "indexer :8103"
  wait_http "feed-api :8104" "http://127.0.0.1:8104/healthz" 90 || fail "feed-api :8104"
  wait_http "dai :8106"      "http://127.0.0.1:8106/healthz" 90 || fail "dai :8106"

  echo
  echo "IDIF backend ready ($MODE mode):"
  echo "  auth     http://127.0.0.1:8101"
  echo "  gateway  http://127.0.0.1:8102"
  echo "  indexer  http://127.0.0.1:8103"
  echo "  feed     http://127.0.0.1:8104"
  echo "  dai      http://127.0.0.1:8106"
  echo "  idif     http://127.0.0.1:$IDIF_PORT"
  if [ "$MODE" = "full" ]; then
    echo "  L1-SOCIAL http://127.0.0.1:$L1_PORT (relay from ../blockchain)"
  else
    echo "  L1-SOCIAL skipped (dai-only minimum)"
  fi
}

do_down() {
  info "Stopping idif-backend..."
  stop_idif_backend
  info "Stopping dai dev services..."
  (cd "$DAI_DIR" && ./scripts/dev.sh down) || true
  # Stop L1-SOCIAL whenever it is up, regardless of the mode used to start it.
  info "Stopping L1-SOCIAL (if running)..."
  (cd "$DAI_DIR" && docker compose -f deploy/compose-base.yml rm -sf social) >/dev/null 2>&1 || true
  log "Backend stopped (postgres/minio left running; docker compose -f deploy/compose-base.yml down to remove)."
}

do_clean() {
  do_down
  info "Dropping disposable E2E databases ($E2E_IDIF_DB, $E2E_SOCIAL_DB)..."
  for db in "$E2E_IDIF_DB" "$E2E_SOCIAL_DB"; do
    validate_e2e_db_name "$db"
    docker exec deploy-postgres-1 psql -U dai -d dai \
      -c "DROP DATABASE IF EXISTS \"$db\" WITH (FORCE);" >/dev/null 2>&1 || true
  done
  log "E2E databases dropped (postgres/minio containers remain)."
}

do_status() {
  for spec in \
    "auth:8101/healthz" "gateway:8102/healthz" "indexer:8103/healthz" \
    "feed:8104/healthz" "dai:8106/healthz" \
    "idif:$IDIF_PORT/healthz"; do
    name=${spec%%:*}; path=${spec#*:}
    if curl -sf --max-time 2 "http://127.0.0.1:${path}" >/dev/null 2>&1; then
      echo "up   ${name} :${path%%/*}"
    else
      echo "down ${name} :${path%%/*}"
    fi
  done
  if curl -sf -X POST --max-time 3 -H 'content-type: application/json' \
    -d '{}' http://127.0.0.1:10091/getTip >/dev/null 2>&1; then
    echo "up   L1-SOCIAL :10091"
  elif [ "$MODE" = "minimal" ]; then
    echo "n/a  L1-SOCIAL :10091 (not needed in dai-only mode)"
  else
    echo "down L1-SOCIAL :10091"
  fi
}

validate_e2e_db_name "$E2E_SOCIAL_DB"
validate_e2e_db_name "$E2E_IDIF_DB"

case "$CMD" in
  up)
    if [ "$MODE" = "minimal" ]; then
      do_up_dai
    else
      do_up_full
    fi
    ;;
  down)   do_down ;;
  clean)  do_clean ;;
  status) do_status ;;
  *)
    echo "usage: $0 [up|down|clean|status] [--minimal|--dai]" >&2
    exit 1
    ;;
esac
