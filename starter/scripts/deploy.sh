#!/usr/bin/env bash
# Deploys realm/ with your own gnokey key and points the web app at it.
#
#   bash scripts/deploy.sh YOUR_KEY_NAME              Onyx testnet (default)
#   NETWORK=gnoland-1 bash scripts/deploy.sh KEY      mainnet, spends real GNOT
#
# It simulates the transaction, shows the cost and asks before anything is sent.
set -euo pipefail
cd "$(dirname "$0")/.."

KEY="${1:-}"
NETWORK="${NETWORK:-$(sed -n 's/.*"network": "\([^"]*\)".*/\1/p' web/src/config.json)}"
case "$NETWORK" in
  onyx-1) REMOTE=https://rpc.onyx.testnets.gno.land:443 GNOWEB=https://onyx.testnets.gno.land ;;
  gnoland-1) REMOTE=https://rpc.gno.land:443 GNOWEB=https://gno.land ;;
  dev) REMOTE=http://127.0.0.1:26657 GNOWEB=http://127.0.0.1:8888 ;;
  *) echo "Unknown network $NETWORK. Use onyx-1 or gnoland-1." >&2; exit 1 ;;
esac
[ -n "$KEY" ] || { echo "Usage: bash scripts/deploy.sh YOUR_KEY_NAME" >&2; exit 1; }
command -v gnokey >/dev/null || { echo "gnokey is missing. See https://docs.gno.land/builders/install" >&2; exit 1; }
HOME_FLAG=()
[ -n "${GNOKEY_HOME:-}" ] && HOME_FLAG=(-home "$GNOKEY_HOME")

ADDRESS="$(gnokey list "${HOME_FLAG[@]}" | awk -v key="$KEY" '$2 == key { for (i = 1; i < NF; i++) if ($i == "addr:") print $(i + 1) }')"
[ -n "$ADDRESS" ] || { echo "No key named $KEY. Run: gnokey list" >&2; exit 1; }

NAME="$(sed -n 's#^module = "gno.land/r/[^/]*/\([a-z0-9_/]*\)"$#\1#p' realm/gnomod.toml)"
[ -n "$NAME" ] || { echo "Could not read the module name from realm/gnomod.toml" >&2; exit 1; }
PKGPATH="gno.land/r/$ADDRESS/$NAME"
printf 'module = "%s"\ngno = "0.9"\n' "$PKGPATH" > realm/gnomod.toml

read -r -s -p "Password for $KEY (press Enter if it has none): " PASSWORD || PASSWORD=""
echo
deploy() {
  printf '%s\n' "$PASSWORD" | gnokey maketx addpkg -pkgpath "$PKGPATH" -pkgdir realm "${HOME_FLAG[@]}" -chainid "$NETWORK" \
    -remote "$REMOTE" -insecure-password-stdin "$@" "$KEY" 2>&1
}

echo "Simulating $PKGPATH on $NETWORK. Nothing is sent yet."
REPORT="$(deploy -gas-wanted 100000000 -gas-fee 1000000ugnot -max-deposit 100000000ugnot -simulate only)" || {
  echo "$REPORT" | grep -vi password >&2
  echo "The simulation failed. Nothing was sent." >&2
  exit 1
}
echo "$REPORT" | grep -E 'GAS USED|STORAGE|TOTAL'
GAS="$(echo "$REPORT" | sed -n 's/.*5% margin: \([0-9]*\).*/\1/p')"
FEE="$(echo "$REPORT" | sed -n 's/.*gas fee: \([0-9]*\)ugnot.*/\1/p')"
STORAGE="$(echo "$REPORT" | sed -n 's/^STORAGE FEE: *\([0-9]*\)ugnot.*/\1/p')"
[ -n "$GAS" ] && [ -n "$FEE" ] || { echo "Could not read the simulation." >&2; exit 1; }
[ "$NETWORK" = gnoland-1 ] && echo "This is MAINNET. The path is permanent and the cost is real GNOT."

read -r -p "Deploy now? [y/N] " ANSWER || ANSWER=""
[ "$ANSWER" = y ] || [ "$ANSWER" = Y ] || { echo "Stopped. Nothing was sent."; exit 0; }
deploy -gas-wanted "$GAS" -gas-fee "$((FEE + 1))ugnot" -max-deposit "$((${STORAGE:-0} * 11 / 10 + 1000))ugnot" | grep -E 'OK|HEIGHT|TX HASH|Error|Data:'

sed -i.bak -e "s#\"pkgPath\": \".*\"#\"pkgPath\": \"$PKGPATH\"#" -e "s#\"network\": \".*\"#\"network\": \"$NETWORK\"#" \
  -e 's#"original": true#"original": false#' web/src/config.json
rm web/src/config.json.bak
echo
echo "Live at $GNOWEB/${PKGPATH#gno.land/}"
echo "Your web app now uses this contract. Run: npm run dev"
