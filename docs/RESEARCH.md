# Research notes

Read on 15 December 2026. Items marked **unverified** were not confirmed and must not be presented as fact.

## Hackathon rules that shape the build

Source: <https://dorahacks.io/hackathon/gnome-tavern/detail>

| Rule | Consequence for Sourdough |
|---|---|
| Submissions close 18 Dec 01:00 UTC (08:00 WIB) | Mainnet must be live before this |
| Second and last GNOT batch: pass GPAS and screening by 16 Dec 01:00 UTC (08:00 WIB); sent by 16 Dec 13:00 UTC | Submit a working testnet build as early as possible |
| GNOT goes to the address that deployed on testnet | One key for testnet and mainnet |
| Must be deployed and working on testnet when submitted, and on mainnet by the deadline | Both deployments are required |
| Details must start with `Mainnet deployment link: ...` and `Mainnet realm or package path: ...` | Add after the mainnet deploy |
| Public repo, README, demo video, short description | All four are mandatory |
| No "Gno" prefix or branding that implies an official connection | "Sourdough" is fine |
| Duplicate, copied or mass generated entries are disqualified; third party components must be credited | Keep a credits section |
| Judging: technical 40, appeal 20, creativity 20, docs and demo 20 | |

Resubmission: the update says a newer submission replaces the earlier one. Terms section 2 allows resubmission only
for a project that did *not* pass initial screening. After passing, edit the existing entry instead of submitting again.

## Networks

| | Mainnet | Testnet |
|---|---|---|
| Chain ID | `gnoland-1` | `onyx-1` |
| RPC | `https://rpc.gno.land:443` | `https://rpc.onyx.testnets.gno.land:443` |
| gnoweb | `https://gno.land` | `https://onyx.testnets.gno.land` |
| Last version in `UPGRADES.md` | v1.8.1 | v1.9.0-rc.2 (since 14 Dec) |
| Faucet | none | <https://faucet.gno.land> |

Queried directly from both RPCs:

- `vm:p:storage_price` is `100ugnot` per byte.
- `vm:p:default_deposit` is `100000000ugnot` (100 GNOT), the cap when `-max-deposit` is omitted.
- `bank:p:restricted_denoms` is empty, so GNOT transfers are open.
- `auth/gasprice` is 1 ugnot per 1000 gas.
- CORS: `Access-Control-Allow-Origin: *`, and the preflight allows `POST` with `content-type`.
- `gno.land/p/nt/markdown/sanitize/v0` and `gno.land/p/nt/avl/v0` exist on both networks.

## Toolchain

- Latest release is v1.9.0 (14 Dec). Mainnet runs v1.8.1, so v1.8.1 is the primary toolchain and v1.9.0 a second check.
- The official installer supports Linux and macOS and writes to `$HOME/.gno/bin`. Windows uses WSL.
- `gno mod init`, `gno fmt`, `gno lint`, `gno test`, `gnodev`, `gnokey maketx addpkg`, `gnokey maketx call`.
- `-simulate only` reports gas and storage without broadcasting. Broadcast with the suggested gas and the suggested fee plus 1 ugnot.
- GPAS explains refused testnet packages: <https://gpas.latest.testnets.gno.land>. Packages are enabled a few seconds after `addpkg`.

## Gno syntax in force

- `gnomod.toml` has `module` and `gno = "0.9"`.
- Writing functions are crossing functions: `func Sign(cur realm, message string)`.
- The caller is `cur.Previous().Address()`. No `IsCurrent()` check is needed on the first `cur`.
- Do not import `chain/runtime/unsafe`, and do not authorize with `OriginCaller()`.
- Tests take the realm too: `func TestX(cur realm, t *testing.T)` and call `Sign(cross(cur), "hi")`.
- User text and the `Render` path go through `sanitize.InlineText` or `sanitize.Block`.
- State stays in unexported variables. Getters return copies, never pointers. `realm` values are never stored.
- Deployment paths use the address namespace `gno.land/{p,r}/<g1 address>/...`, which needs no registration.

## Reading source over RPC

`abci_query` with path `vm/qfile`: the package path returns a newline separated file list, and `path/file` returns the body.
Reading a deployed package showed that the chain appends this to `gnomod.toml`:

```toml
[addpkg]
  creator = "g1..."
  height = 1501664
  max_deposit = "20000000ugnot"
```

So the source hash differs between networks even when every `.gno` file is identical, and it can only be computed after
deployment. Each network's catalog registers its own hash.

## Adena

Source: <https://docs.adena.app/integrations/llms.txt>

- `window.adena` is injected by the Chrome and Firefox extensions. Mobile support: **unverified**, so phones are read-only plus simulation.
- `AddEstablish(name, chainIds?)` returns `ALREADY_CONNECTED` (code 4001) when already connected, which is not an error for us.
- `GetAccount()` returns `address`, `coins`, `chainId`. `GetNetwork()` returns `chainId`, `rpcUrl`.
- `SwitchNetwork(chainId)` may return `UNADDED_NETWORK`; then call `AddNetwork({chainId, rpcUrl, chainName})`.
- `DoContract({messages: [{type: "/vm.m_call", value: {caller, send, pkg_path, func, args}}], networkInfo?})` returns `data.hash` and `data.height`.
- Code 4000 covers every rejection and 4001 covers unrelated results, so `type` decides the state and `code` only supports it.

## Similar projects

- **Palimpsest**: "Fork a live Gno realm in one command", with lineage and author payment. It fetches source, hashes it and deploys.
- **Realm**: a developer console with packages, bounties and treasury, plus a database and an API.

Sourdough must not lead with "fork in one command", because Palimpsest already does. The difference is a complete app:
contract, tests, web UI and wallet flow, which people try before they copy.

## Differences from the PRD

| PRD | Found | Decision |
|---|---|---|
| One source hash per template version | The chain rewrites `gnomod.toml` per deployment | Hash the bytes the RPC serves, one entry per network |
| "Exact on-chain code" | `module` in `gnomod.toml` must change for the new owner | `.gno` files stay byte-identical. Only `gnomod.toml` changes, and the UI says so |
| Filetests for every realm | A filetest imports the realm by its full path, which breaks a byte-identical copy | `_test.gno` ships with the package; filetests stay in the repository |
| Title and accent are customised | Putting them in the contract would break the hash match | They live in the web app configuration only |
| v1.9.0 is the latest release | Mainnet runs v1.8.1 | Use only features available in v1.8.1 |
| Match Adena errors by type and code | Codes are shared by unrelated errors | `type` first |
