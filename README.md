# Sourdough

Try an app running on Gno.land, then copy its exact on-chain code into your own project.

![Sourdough start page: a night sky with the Milky Way over mountains, a centered headline and three cards, one per live template](docs/images/hero.png)

## For judges, 30 seconds

1. Open the site: **SITE_URL** (testnet: Onyx, `onyx-1`).
2. Sign the guestbook. Without a wallet it is a labelled simulation; with Adena it is a real transaction.
3. Open any template and press **Verify now**. Your browser downloads each file from the node, hashes it, and compares
   the result with the hash registered in the on-chain catalog.
4. Copy the command and run it in an empty folder. It runs the same check before it writes anything:

```sh
npx github:SannyDermawan/Sourdough- new guestbook my-guestbook
```

| | Testnet (`onyx-1`) | Mainnet (`gnoland-1`) |
|---|---|---|
| Catalog | TESTNET_CATALOG_LINK | MAINNET_CATALOG_LINK |
| Guestbook | TESTNET_GUESTBOOK_LINK | MAINNET_GUESTBOOK_LINK |
| Poll | TESTNET_POLL_LINK | MAINNET_POLL_LINK |
| Members | TESTNET_MEMBERS_LINK | MAINNET_MEMBERS_LINK |
| Deploy transactions | [deployments/onyx-1.json](deployments/onyx-1.json) | [deployments/gnoland-1.json](deployments/gnoland-1.json) |

Demo video: VIDEO_LINK

## What it does

Sourdough is three small, working Gno apps and a way to take them home:

- **Guestbook:** leave a message that lives on-chain.
- **Poll:** one address, one vote, final when the poll closes.
- **Members:** a public list that members manage themselves.

Each one runs on Gno.land, has a web app on this site, and is registered in a catalog realm together with a SHA-256
hash of its source. The CLI copies a template into a new folder with the contract, a React web app already wired to
Adena, and a deploy script that publishes it under your own address.

## Why Gno

On Gno.land the source code of every package is stored on-chain and served by any node. That makes "copy the app you
just used" literal: the files the CLI downloads are the files the chain runs, and anyone can check that by hashing
them. Rendering (`Render`) also lets each contract describe itself as Markdown and JSON, so the web apps need no
backend or indexer.

## Use it

You need Node 20 or newer. Deploying needs [gnokey](https://docs.gno.land/builders/install) (on Windows, use WSL).

```sh
npx github:SannyDermawan/Sourdough- new poll bake-club --title "Bake Club" --accent "#3DD68C"
cd bake-club
npm install && npm run dev            # the web app, reading the original contract
bash scripts/deploy.sh YOUR_KEY_NAME  # your own copy on testnet
```

Options: `--network onyx-1|gnoland-1`, `--address g1...` to set your package path ahead of time.
The deploy script simulates first, shows the cost in GNOT, and only broadcasts after you confirm. Your key and password
stay in gnokey; Sourdough never asks for them. On mainnet it warns that real GNOT is spent.

Deploying a copy costs about 1.3 GNOT (Guestbook), 1.9 GNOT (Poll) or 1.8 GNOT (Members), mostly the storage deposit.
These figures were simulated on a local chain; the script simulates again on your network before it asks.

## How it works

```
contracts/         Gno packages
  crumb/           shared helpers: text cleaning, paging, JSON
  guestbook/       poll/   members/     the three templates, with tests and filetests
  catalog/         admin-registered list of templates: version, path, source hash
lib/, bin/         the CLI: reads the catalog, downloads the source over RPC, checks the hash, writes the project
starter/           what goes into every copied project: web app, per-template App.tsx, deploy script
site/              the website (Vite, React, Tailwind, React Three Fiber)
scripts/           deploy.sh for the whole project, admin.mjs for the catalog and snapshots
```

The source hash is defined in [docs/HASH.md](docs/HASH.md): files sorted by name, each name and body
length-prefixed, SHA-256 over the result. The browser (Web Crypto) and the CLI (Node) use the same code
([lib/source.js](lib/source.js)). A match means the code you copy is the code that is running. It is not an audit.

Writes go through Adena (`/vm.m_call`). Every transaction shows its state: preparing, waiting for approval, sent,
confirmed, rejected or failed, with the reason from the chain. Without a wallet, actions are simulated in the browser
and marked "Simulation, not saved on-chain". When the RPC is down, the site shows a snapshot labelled with its block
height.

## Tests

```sh
npm test                                   # CLI: 12 tests
cd contracts && gno test ./...             # contracts: unit tests and filetests for all 5 packages
cd site && npm run dev -- --port 5173      # then, in another terminal:
cd site && node --test test/e2e.test.js    # browser: 15 tests with a fake node and a fake Adena
```

Contract tests pass on Gno v1.8.1 (mainnet) and v1.9.0. The end-to-end tests drive Chromium through Playwright; set
`BROWSER_CHANNEL=chrome` or `BROWSER_PATH=/path/to/chrome` if Edge is not installed.

To run everything locally:

```sh
gnodev local -no-watch -empty-blocks           # local chain; gnodev funds its test1 account
bash scripts/deploy.sh dev test1 --yes         # with test1 in your gnokey keybase (GNOKEY_HOME to pick one)
cd site && npm run dev
```

## Deploying the whole project

```sh
bash scripts/deploy.sh onyx-1 YOUR_KEY_NAME     # testnet
bash scripts/deploy.sh gnoland-1 YOUR_KEY_NAME  # mainnet, asks before every transaction
```

The script builds the packages under your address, skips what is already live, simulates and prices each transaction,
registers the three templates and their hashes in the catalog, records every transaction in `deployments/`, points
`lib/catalog.js` at the new catalog and refreshes the site's offline snapshot. A full deploy costs about 8.8 GNOT
(simulated on a local chain).

## Security and limits

- Not audited. The contracts are small and tested, but no one has reviewed them independently.
- The catalog has a single admin, the deployer. Registered versions cannot be changed, only added.
- A matching hash proves the files are the ones on-chain; it says nothing about whether the code is correct.
- Guestbook messages are plain text, cleaned with `sanitize.InlineText`, at most 280 characters, one per address every
  5 blocks. Poll and Members have similar limits; see the contracts.
- Sending real transactions needs the Adena browser extension, so on phones the apps work in simulation only.
- The explorer link format (gnoscan) is not confirmed for testnet.

## Credits

- [Gno.land](https://gno.land) packages `p/nt/avl/v0` and `p/nt/markdown/sanitize/v0`, and the Gno toolchain (Apache 2.0).
- [Adena](https://adena.app) wallet API.
- React, Vite and Tailwind CSS (MIT).
- Fonts: Geist, Inter and JetBrains Mono (SIL Open Font License), self-hosted via Fontsource.
- The night sky is generated in code with numpy and Pillow ([site/scripts/make-sky.py](site/scripts/make-sky.py)); it is not a photo and is not taken from any other site.

Built for the Gnome Tavern hackathon. Not affiliated with Gno.land or NewTendermint.

## License

[MIT](LICENSE)
