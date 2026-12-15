#!/usr/bin/env node
// Helpers for scripts/deploy.sh. Run with no arguments for usage.
import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CATALOGS, findTemplate } from '../lib/catalog.js';
import { hashSource, readSource } from '../lib/source.js';
import { latestHeight, NETWORKS, query, readJSON } from '../starter/web/src/chain.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
/** The public test address used in contracts/ so that tests run before deployment. */
export const DEV_ADDRESS = 'g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5';
const ADDRESS = /^g1[02-9ac-hj-np-z]{38}$/;

/** Deployment order: the package first, the catalog last. */
export const PACKAGES = ['crumb', 'guestbook', 'poll', 'members', 'catalog'];
export const TEMPLATES = {
  guestbook: 'Leave a message that lives on-chain.',
  poll: 'One address, one vote, final when the poll closes.',
  members: 'A public list that members manage themselves.',
};
export const VERSION = '1.0.0';

export const pkgPath = (address, name) => `gno.land/${name === 'crumb' ? 'p' : 'r'}/${address}/sourdough/${name}`;

function network(id) {
  const found = NETWORKS[id];
  if (!found) throw new Error(`Unknown network ${id}. Use onyx-1, gnoland-1 or dev.`);
  return found;
}

function checkAddress(address) {
  if (!ADDRESS.test(address ?? '')) throw new Error(`Not a Gno.land address: ${address}`);
}

/** Copies the contracts for deployment under another address. Filetests stay in the repository. */
async function build(address, out) {
  checkAddress(address);
  await rm(out, { recursive: true, force: true });
  for (const name of PACKAGES) {
    const from = path.join(ROOT, 'contracts', name);
    await mkdir(path.join(out, name), { recursive: true });
    for (const entry of await readdir(from, { withFileTypes: true })) {
      if (!entry.isFile() || entry.name.endsWith('_filetest.gno')) continue;
      const text = await readFile(path.join(from, entry.name), 'utf8');
      await writeFile(path.join(out, name, entry.name), text.replaceAll(DEV_ADDRESS, address));
    }
  }
  console.log(out);
}

async function exists(id, target) {
  try {
    const list = new TextDecoder().decode(await query(network(id).rpc, 'vm/qfile', target));
    return list.split('\n').some((line) => line.endsWith('.gno'));
  } catch (error) {
    if (error.constructor.name === 'RpcUnavailable') throw error;
    return false;
  }
}

/** Reads the deployment record, updates it and writes it back. */
async function record(id, change) {
  const file = path.join(ROOT, 'deployments', `${id}.json`);
  let data = { network: id };
  try {
    data = JSON.parse(await readFile(file, 'utf8'));
  } catch {}
  change(data);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, `${JSON.stringify(data, null, 2)}\n`);
}

/** Points lib/catalog.js at the deployed catalog. */
async function setCatalog(id, catalogPath) {
  const file = path.join(ROOT, 'lib', 'catalog.js');
  const text = await readFile(file, 'utf8');
  const pattern = new RegExp(`(^\\s*'?${id.replace('-', '\\-')}'?: )'[^']*'`, 'm');
  if (!pattern.test(text)) throw new Error(`lib/catalog.js has no entry for ${id}`);
  await writeFile(file, text.replace(pattern, `$1'${catalogPath}'`));
}

/** Saves what the site shows when the RPC is down: source, catalog entry and first page of data. */
async function snapshot(ids) {
  const file = path.join(ROOT, 'site', 'src', 'snapshot.json');
  let all = {};
  try {
    all = JSON.parse(await readFile(file, 'utf8'));
  } catch {}
  for (const id of ids) {
    const { rpc } = network(id);
    const catalog = CATALOGS[id];
    if (!catalog) continue;
    const height = await latestHeight(rpc);
    const saved = {};
    for (const slug of Object.keys(TEMPLATES)) {
      try {
        const entry = await findTemplate(rpc, catalog, slug);
        const files = {};
        for (const { name, body } of await readSource(rpc, entry.path)) files[name] = new TextDecoder().decode(body);
        saved[slug] = { height, entry, files, data: await readJSON(rpc, entry.path, 'json') };
      } catch (error) {
        console.error(`Skipped ${slug} on ${id}: ${error.message}`);
      }
    }
    all[id] = saved;
    console.log(`Saved ${Object.keys(saved).length} templates from ${id} at block ${height}`);
  }
  await writeFile(file, `${JSON.stringify(all)}\n`);
}

const commands = {
  // Prints the RPC address of a network.
  rpc: async (id) => console.log(network(id).rpc),
  web: async (id) => console.log(network(id).web),
  path: async (address, name) => console.log(pkgPath(address, name)),
  build,
  // Exit code 0 when the package is live.
  exists: async (id, target) => {
    process.exitCode = (await exists(id, target)) ? 0 : 1;
  },
  hash: async (id, target) => console.log(await hashSource(await readSource(network(id).rpc, target))),
  // Prints the registered hash of a template, or nothing.
  registered: async (id, catalogPath, slug) => {
    try {
      const entry = await findTemplate(network(id).rpc, catalogPath, slug);
      if (entry.version === VERSION) console.log(entry.hash);
    } catch (error) {
      if (error.constructor.name === 'RpcUnavailable') throw error;
    }
  },
  summary: async (slug) => console.log(TEMPLATES[slug]),
  version: async () => console.log(VERSION),
  templates: async () => console.log(Object.keys(TEMPLATES).join(' ')),
  packages: async () => console.log(PACKAGES.join(' ')),
  // record-tx <network> <address> <name> <tx hash> <height>
  'record-package': async (id, address, name, tx, height) =>
    record(id, (data) => {
      data.address = address;
      data.packages ??= {};
      data.packages[name] = { path: pkgPath(address, name), tx, height: Number(height) };
    }),
  'record-template': async (id, slug, target, hash, tx, height) =>
    record(id, (data) => {
      data.templates ??= {};
      data.templates[slug] = { version: VERSION, path: target, hash, tx, height: Number(height) };
    }),
  'set-catalog': setCatalog,
  snapshot: async (...ids) => snapshot(ids.length ? ids : ['onyx-1', 'gnoland-1']),
};

// Runs only as a script, so tests can import the constants above.
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const [command, ...args] = process.argv.slice(2);
  if (!commands[command]) {
    console.error(`Usage: node scripts/admin.mjs <${Object.keys(commands).join('|')}> ...`);
    process.exit(2);
  }
  try {
    await commands[command](...args);
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}
