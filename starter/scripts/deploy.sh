#!/usr/bin/env bash
# Deploys realm/ to the Onyx testnet with your own gnokey key.
set -euo pipefail
cd "$(dirname "$0")/.."

KEY="${1:-}"
CHAIN_ID="${CHAIN_ID:-onyx-1}"
REMOTE="${REMOTE:-https://rpc.onyx.testnets.gno.land:443}"
GNOWEB="${GNOWEB:-https://onyx.testnets.gno.land}"
[ -n "$KEY" ] || { echo "Usage: bash scripts/deploy.sh YOUR_KEY_NAME" >&2; exit 1; }
command -v gnokey >/dev/null || { echo "gnokey is missing. See https://docs.gno.land/builders/install" >&2; exit 1; }

ADDRESS="$(gnokey list | awk -v key="$KEY" '$2 == key { for (i = 1; i < NF; i++) if ($i == "addr:") print $(i + 1) }')"
[ -n "$ADDRESS" ] || { echo "No key named $KEY. Run: gnokey list" >&2; exit 1; }

NAME="$(sed -n 's#^module = "gno.land/r/[^/]*/\([a-z0-9_/]*\)"$#\1#p' realm/gnomod.toml)"
[ -n "$NAME" ] || { echo "Could not read the module name from realm/gnomod.toml" >&2; exit 1; }
PKGPATH="gno.land/r/$ADDRESS/$NAME"
printf 'module = "%s"\ngno = "0.9"\n' "$PKGPATH" > realm/gnomod.toml

deploy() {
  gnokey maketx addpkg -pkgpath "$PKGPATH" -pkgdir realm -chainid "$CHAIN_ID" -remote "$REMOTE" "$@" "$KEY"
}

echo "Simulating $PKGPATH on $CHAIN_ID. Nothing is sent yet."
REPORT="$(deploy -gas-wanted 100000000 -gas-fee 100000ugnot -simulate only)"
echo "$REPORT" | grep -E 'GAS USED|STORAGE|TOTAL'
GAS="$(echo "$REPORT" | sed -n 's/.*5% margin: \([0-9]*\).*/\1/p')"
FEE="$(echo "$REPORT" | sed -n 's/.*gas fee: \([0-9]*\)ugnot.*/\1/p')"
[ -n "$GAS" ] && [ -n "$FEE" ] || { echo "The simulation failed." >&2; exit 1; }

read -r -p "Deploy now? [y/N] " ANSWER
[ "$ANSWER" = y ] || [ "$ANSWER" = Y ] || { echo "Stopped. Nothing was sent."; exit 0; }
deploy -gas-wanted "$GAS" -gas-fee "$((FEE + 1))ugnot"

sed -i.bak -e "s#\"pkgPath\": \".*\"#\"pkgPath\": \"$PKGPATH\"#" -e "s#\"network\": \".*\"#\"network\": \"$CHAIN_ID\"#" \
  -e 's#"original": true#"original": false#' web/src/config.json
rm web/src/config.json.bak
echo
echo "Live at $GNOWEB/${PKGPATH#gno.land/}"
echo "Your web app now uses this contract. Run: npm run dev"
