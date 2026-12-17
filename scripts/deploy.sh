#!/usr/bin/env bash
# Deploys the Sourdough contracts with your own gnokey key and registers them in the catalog.
#
#   bash scripts/deploy.sh onyx-1 YOUR_KEY_NAME        testnet
#   bash scripts/deploy.sh gnoland-1 YOUR_KEY_NAME     mainnet, spends real GNOT
#
# The script simulates every transaction and shows its cost before it is sent. It asks for your
# key password once and keeps it in memory only while it runs. Packages that are already live
# and templates that are already registered are skipped, so it is safe to run again.
# Options: --yes skips the questions (never use it on mainnet unless you checked the costs).
set -euo pipefail
cd "$(dirname "$0")/.."

NETWORK="${1:-}"
KEY="${2:-}"
YES=""
[ "${3:-}" = "--yes" ] && YES=1
GNOKEY_HOME="${GNOKEY_HOME:-}"
if [ -z "$NETWORK" ] || [ -z "$KEY" ]; then
  echo "Usage: bash scripts/deploy.sh <onyx-1|gnoland-1> <key name> [--yes]" >&2
  exit 1
fi
command -v gnokey >/dev/null || { echo "gnokey is missing. See https://docs.gno.land/builders/install" >&2; exit 1; }
command -v node >/dev/null || { echo "Node.js 20 or newer is missing." >&2; exit 1; }

admin() { node scripts/admin.mjs "$@"; }
HOME_FLAG=()
[ -n "$GNOKEY_HOME" ] && HOME_FLAG=(-home "$GNOKEY_HOME")

REMOTE="$(admin rpc "$NETWORK")"
GNOWEB="$(admin web "$NETWORK")"
ADDRESS="$(gnokey list "${HOME_FLAG[@]}" | awk -v key="$KEY" '$2 == key { for (i = 1; i < NF; i++) if ($i == "addr:") print $(i + 1) }')"
[ -n "$ADDRESS" ] || { echo "No key named $KEY. Run: gnokey list" >&2; exit 1; }

echo "Network:  $NETWORK ($REMOTE)"
echo "Deployer: $ADDRESS"
if [ "$NETWORK" = "gnoland-1" ]; then
  echo
  echo "This is MAINNET. Package paths are permanent and every transaction spends real GNOT."
  YES=""
fi

ask() {
  [ -n "$YES" ] && return 0
  local answer
  read -r -p "$1 [y/N] " answer
  [ "$answer" = y ] || [ "$answer" = Y ]
}

read -r -s -p "Password for $KEY (press Enter if it has none): " PASSWORD || PASSWORD=""
echo

BUILD="$(mktemp -d)"
trap 'rm -rf "$BUILD"; PASSWORD=""' EXIT
admin build "$ADDRESS" "$BUILD" >/dev/null

TOTAL_SPENT=0
# run <simulate|broadcast> <gas> <fee> <deposit> <gnokey maketx arguments...>
run() {
  local mode="$1" gas="$2" fee="$3" deposit="$4"
  shift 4
  local cmd="$1"
  shift
  local extra=()
  [ "$mode" = simulate ] && extra=(-simulate only)
  printf '%s\n' "$PASSWORD" | gnokey maketx "$cmd" "$@" "${HOME_FLAG[@]}" -gas-wanted "$gas" -gas-fee "$fee" \
    -max-deposit "$deposit" -chainid "$NETWORK" -remote "$REMOTE" -insecure-password-stdin "${extra[@]}" "$KEY" 2>&1
}

# send <label> <gnokey maketx arguments...>. Sets TX_HASH and TX_HEIGHT.
send() {
  local label="$1"
  shift
  local report gas fee storage
  local attempt
  # Right after a transaction the node can still report the old account sequence, so retry.
  for attempt in 1 2 3 4; do
    report="$(run simulate 100000000 1000000ugnot 100000000ugnot "$@")" && break
    if [ "$attempt" = 4 ] || ! echo "$report" | grep -q 'signature verification failed'; then
      echo "$report" | grep -vi password >&2
      echo "The simulation of $label failed. Nothing was sent." >&2
      exit 1
    fi
    sleep 3
  done
  gas="$(echo "$report" | sed -n 's/.*5% margin: \([0-9]*\).*/\1/p')"
  fee="$(echo "$report" | sed -n 's/.*gas fee: \([0-9]*\)ugnot.*/\1/p')"
  storage="$(echo "$report" | sed -n 's/^STORAGE FEE: *\([0-9]*\)ugnot.*/\1/p')"
  storage="${storage:-0}"
  # Testnet enables new packages later (GPAS), so its simulation reports no storage for addpkg.
  # Estimate it from the package size: 100 ugnot per byte, doubled for what the chain adds.
  local prev="" arg
  for arg in "$@"; do
    if [ "$prev" = -pkgdir ]; then
      local bytes
      bytes="$(cat "$arg"/* | wc -c)"
      [ "$storage" -lt $((bytes * 200)) ] && storage=$((bytes * 200))
    fi
    prev="$arg"
  done
  [ -n "$gas" ] && [ -n "$fee" ] || { echo "$report" >&2; echo "Could not read the simulation of $label." >&2; exit 1; }
  local cost=$((fee + 1 + storage))
  printf '%s: gas fee %s ugnot + storage deposit %s ugnot = %s GNOT\n' "$label" "$((fee + 1))" "$storage" "$(awk -v u="$cost" 'BEGIN { printf "%.6f", u / 1000000 }')"
  ask "Send $label?" || { echo "Stopped. Nothing more was sent."; exit 0; }
  # Allow 10% more deposit than simulated, since the state can grow between the two steps.
  if ! report="$(run broadcast "$gas" "$((fee + 1))ugnot" "$((storage + storage / 10 + 1000))ugnot" "$@")"; then
    echo "$report" | grep -vi password >&2
    echo "$label failed." >&2
    exit 1
  fi
  TX_HASH="$(echo "$report" | sed -n 's/^TX HASH: *\([^ ]*\).*/\1/p')"
  TX_HEIGHT="$(echo "$report" | sed -n 's/^HEIGHT: *\([0-9]*\).*/\1/p')"
  TOTAL_SPENT=$((TOTAL_SPENT + cost))
  echo "  sent: tx $TX_HASH, block $TX_HEIGHT"
}

echo
for NAME in $(admin packages); do
  PKGPATH="$(admin path "$ADDRESS" "$NAME")"
  if admin exists "$NETWORK" "$PKGPATH"; then
    echo "$NAME is already live at $PKGPATH"
    continue
  fi
  send "deploy $NAME" addpkg -pkgpath "$PKGPATH" -pkgdir "$BUILD/$NAME"
  admin record-package "$NETWORK" "$ADDRESS" "$NAME" "$TX_HASH" "$TX_HEIGHT"
  # Packages are usable a few seconds after they are added. Testnet checks new packages first.
  LIVE=""
  for _ in $(seq 1 45); do admin exists "$NETWORK" "$PKGPATH" && { LIVE=1; break; }; sleep 2; done
  if [ -z "$LIVE" ]; then
    echo "$NAME was sent but is not readable yet. If testnet refused it, the reason is at https://gpas.latest.testnets.gno.land" >&2
    echo "Run the same command again in a minute: finished steps are skipped." >&2
    exit 1
  fi
done

CATALOG="$(admin path "$ADDRESS" catalog)"
admin set-catalog "$NETWORK" "$CATALOG"
echo
for SLUG in $(admin templates); do
  PKGPATH="$(admin path "$ADDRESS" "$SLUG")"
  HASH="$(admin hash "$NETWORK" "$PKGPATH")"
  REGISTERED="$(admin registered "$NETWORK" "$CATALOG" "$SLUG")"
  if [ -n "$REGISTERED" ]; then
    [ "$REGISTERED" = "$HASH" ] && echo "$SLUG $(admin version) is already registered, hash $HASH" && continue
    echo "$SLUG is registered with hash $REGISTERED, but the source now hashes to $HASH." >&2
    exit 1
  fi
  send "register $SLUG" call -pkgpath "$CATALOG" -func Register \
    -args "$SLUG" -args "$(admin version)" -args "$PKGPATH" -args "$HASH" -args "$(admin summary "$SLUG")"
  admin record-template "$NETWORK" "$SLUG" "$PKGPATH" "$HASH" "$TX_HASH" "$TX_HEIGHT"
done

echo
[ "$NETWORK" = dev ] || admin snapshot "$NETWORK" || echo "Could not save the snapshot. Run later: node scripts/admin.mjs snapshot $NETWORK"
echo
echo "Done. Spent about $(awk -v u="$TOTAL_SPENT" 'BEGIN { printf "%.6f", u / 1000000 }') GNOT in this run."
echo "Catalog: $GNOWEB/${CATALOG#gno.land/}"
if [ "$NETWORK" = dev ]; then
  echo "Updated lib/catalog.js for the local chain."
else
  echo "Updated: lib/catalog.js, deployments/$NETWORK.json, site/src/snapshot.json. Commit and push them:"
  echo "  git add lib/catalog.js deployments site/src/snapshot.json && git commit -m \"Deploy to $NETWORK\" && git push"
fi
