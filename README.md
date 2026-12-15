# Sourdough

Try an app running on Gno.land, then copy its exact on-chain code into your own project.

**Status: in development.** The Guestbook flow works on a local Gno chain. Nothing is deployed to testnet or mainnet
yet, so the copy command does not work on public networks. Poll and Members are not built.

| Folder | Contents |
|---|---|
| `contracts/` | Gno packages: `crumb` (helpers), `guestbook`, `catalog` |
| `bin/`, `lib/` | The CLI that fetches, verifies and copies a template |
| `starter/` | Web app and deploy script that go into every copied project |
| `site/` | The website |
| `docs/` | [Research](docs/RESEARCH.md), [source hash](docs/HASH.md), [design](docs/design/DESIGN.md) |

## Develop

```sh
npm test                             # CLI tests
cd contracts && gno test ./...       # contract tests, needs the Gno toolchain
cd contracts && gnodev local .       # local chain
cd site && npm install && npm run dev -- --port 5173
cd site && node --test test/e2e.test.js   # browser tests, with the dev server running
```

The contracts have not been audited.
