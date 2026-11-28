#!/usr/bin/env bash
# live-env.sh — shared production backend environment loader.
#
# Sourced by deploy.sh (APK/PDF) and deploy/tag.sh (web). It fills every
# EXPO_PUBLIC_*_URL from the region deploy env, while explicit values already in
# the environment win. `REGION` must be set by the caller.
#
# The deploy env carries NEXT_PUBLIC_* for the web build; the mobile/web builds
# use the same URLs under EXPO_PUBLIC_*.

load_live_env() {
  local file="../dai/deploy/env/.env.$REGION"
  local source="environment"
  if [ ! -f "$file" ]; then
    file="deploy/env/.env.$REGION"
  fi
  [ -f "$file" ] && source="$file"

  local auth="" gateway="" indexer="" feed="" kyc="" dai="" idif="" l1="" crash=""
  if [ -f "$file" ]; then
    auth="$(sed -n 's/^NEXT_PUBLIC_AUTH_URL=//p' "$file" | head -1)"
    gateway="$(sed -n 's/^NEXT_PUBLIC_GATEWAY_URL=//p' "$file" | head -1)"
    indexer="$(sed -n 's/^NEXT_PUBLIC_INDEXER_URL=//p' "$file" | head -1)"
    feed="$(sed -n 's/^NEXT_PUBLIC_FEED_URL=//p' "$file" | head -1)"
    dai="$(sed -n 's/^NEXT_PUBLIC_DAI_URL=//p' "$file" | head -1)"
    idif="$(sed -n 's/^NEXT_PUBLIC_IDIF_URL=//p' "$file" | head -1)"
    kyc="$(sed -n 's/^NEXT_PUBLIC_KYC_URL=//p' "$file" | head -1)"
    l1="$(sed -n 's/^NEXT_PUBLIC_L1_ORDER_URL=//p' "$file" | head -1)"
    crash="$(sed -n 's/^NEXT_PUBLIC_CRASH_REPORT_URL=//p' "$file" | head -1)"
  fi

  # Explicit environment values win; the deploy env fills the rest.
  auth="${EXPO_PUBLIC_AUTH_URL:-$auth}"
  gateway="${EXPO_PUBLIC_GATEWAY_URL:-$gateway}"
  indexer="${EXPO_PUBLIC_INDEXER_URL:-$indexer}"
  feed="${EXPO_PUBLIC_FEED_URL:-$feed}"
  dai="${EXPO_PUBLIC_DAI_URL:-$dai}"
  idif="${EXPO_PUBLIC_IDIF_URL:-$idif}"
  kyc="${EXPO_PUBLIC_KYC_URL:-$kyc}"
  l1="${EXPO_PUBLIC_L1_ORDER_URL:-$l1}"
  crash="${EXPO_PUBLIC_CRASH_REPORT_URL:-$crash}"
  [ -n "$kyc" ] || kyc="$idif"
  # The IDIF backend is the crash collector.
  [ -n "$crash" ] || [ -z "$idif" ] || crash="${idif%/}/crashes"

  local missing=()
  export EXPO_PUBLIC_BACKEND_MODE=live
  export EXPO_PUBLIC_AUTH_URL="$auth"
  export EXPO_PUBLIC_GATEWAY_URL="$gateway"
  export EXPO_PUBLIC_INDEXER_URL="$indexer"
  export EXPO_PUBLIC_FEED_URL="$feed"
  export EXPO_PUBLIC_IDIF_URL="$idif"
  export EXPO_PUBLIC_KYC_URL="$kyc"
  export EXPO_PUBLIC_DAI_URL="$dai"
  export EXPO_PUBLIC_L1_ORDER_URL="$l1"
  export EXPO_PUBLIC_CRASH_REPORT_URL="$crash"
  for var in EXPO_PUBLIC_AUTH_URL EXPO_PUBLIC_GATEWAY_URL EXPO_PUBLIC_INDEXER_URL \
             EXPO_PUBLIC_FEED_URL EXPO_PUBLIC_IDIF_URL EXPO_PUBLIC_KYC_URL \
             EXPO_PUBLIC_DAI_URL EXPO_PUBLIC_L1_ORDER_URL EXPO_PUBLIC_CRASH_REPORT_URL; do
    [ -n "${!var:-}" ] || missing+=("$var")
  done
  if [ "${#missing[@]}" -gt 0 ]; then
    if [ "$source" != "environment" ]; then
      echo "live env: $source is missing/empty: ${missing[*]}" >&2
    else
      echo "live env: missing deploy env for $REGION; set: ${missing[*]}" >&2
    fi
    echo "    EXPO_PUBLIC_IDIF_URL must point at the production IDIF backend (:8110)." >&2
    echo "    EXPO_PUBLIC_L1_ORDER_URL must be a publicly trusted HTTPS host (the" >&2
    echo "    built-in 92.5.34.128 relay uses a self-signed certificate)." >&2
    return 1
  fi

  echo "live env: $source (idif: $idif)"
}
