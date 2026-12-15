import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { access, mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { after, before, beforeEach, test } from 'node:test';
import { create, ownModule, UserError } from '../lib/create.js';
import { hashSource } from '../lib/source.js';

const PKG = 'gno.land/r/g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5/sourdough/guestbook';
const CATALOG = 'gno.land/r/test/catalog';
const bytes = (text) => new TextEncoder().encode(text);
const ADDRESS = 'g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5';

let server, rpc, cwd, files, hash;

/** A node that serves `files` and a catalog with one template. */
function answer(queryPath, data) {
  if (queryPath === 'vm/qrender') {
    const templates = [{ slug: 'guestbook', version: '1.0.0', path: PKG, hash, summary: 'x', height: 1 }];
    return JSON.stringify({ total: 1, page: 1, pages: 1, templates });
  }
  if (data === PKG) return Object.keys(files).join('\n');
  return files[data.slice(PKG.length + 1)];
}

before(async () => {
  server = createServer(async (request, response) => {
    let body = '';
    for await (const chunk of request) body += chunk;
    const { params } = JSON.parse(body);
    const text = answer(params.path, Buffer.from(params.data, 'base64').toString());
    const base = text === undefined ? { Error: { '@type': '/missing' } } : { Data: Buffer.from(text).toString('base64') };
    response.end(JSON.stringify({ jsonrpc: '2.0', id: 1, result: { response: { ResponseBase: base } } }));
  }).listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  rpc = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

beforeEach(async (context) => {
  cwd = await mkdtemp(path.join(os.tmpdir(), 'sourdough-test-'));
  files = {
    'gnomod.toml': `module = "${PKG}"\ngno = "0.9"\n\n[addpkg]\n  creator = "g1x"\n  height = 5\n`,
    'guestbook.gno': 'package guestbook\n\n// é, exact bytes\r\n',
  };
  hash = await hashSource(Object.entries(files).map(([name, body]) => ({ name, body: bytes(body) })));
  context.after?.(() => rm(cwd, { recursive: true, force: true }));
});

const run = (options) => create({ template: 'guestbook', folder: 'my-app', rpc, catalog: CATALOG, cwd, ...options });
const rejects = async (options, pattern) => {
  const before = await readdir(cwd);
  await assert.rejects(run(options), (error) => error instanceof UserError && pattern.test(error.message));
  assert.deepEqual(await readdir(cwd), before, 'nothing may be written');
};

test('hash is stable, ordered by name and covers names and bodies', async () => {
  const a = { name: 'a', body: bytes('1') };
  const b = { name: 'b', body: bytes('2') };
  assert.equal(await hashSource([a, b]), await hashSource([b, a]));
  assert.notEqual(await hashSource([a, b]), await hashSource([{ name: 'a', body: bytes('1b2') }]));
  assert.equal(await hashSource([]), 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
});

test('creates a complete project', async () => {
  const steps = [];
  await create({ template: 'guestbook', folder: 'my-app', title: 'Coffee "Club"', accent: '#112233', address: ADDRESS, rpc, catalog: CATALOG, cwd }, (n) => steps.push(n));
  const at = (name) => readFile(path.join(cwd, 'my-app', name), 'utf8');
  assert.deepEqual(steps, [1, 2, 3, 4, 5]);
  assert.equal(await at('realm/guestbook.gno'), files['guestbook.gno']);
  const gnomod = await at('realm/gnomod.toml');
  assert.match(gnomod, new RegExp(`^module = "gno.land/r/${ADDRESS}/myapp/guestbook"`));
  assert.doesNotMatch(gnomod, /addpkg/);
  const config = JSON.parse(await at('web/src/config.json'));
  assert.equal(config.title, 'Coffee "Club"');
  assert.equal(config.accent, '#112233');
  assert.equal(JSON.parse(await at('sourdough.json')).hash, hash);
  for (const name of ['package.json', 'README.md', '.gitignore', 'scripts/deploy.sh', 'web/index.html', 'web/src/App.tsx']) {
    assert.ok((await at(name)).length, name);
  }
  assert.deepEqual(await readdir(cwd), ['my-app']);
});

test('uses an existing empty folder', async () => {
  await mkdir(path.join(cwd, 'my-app'));
  await run();
  assert.ok((await readdir(path.join(cwd, 'my-app'))).includes('realm'));
});

test('stops on a hash mismatch', async () => {
  files['guestbook.gno'] += '// changed';
  await rejects({}, /does not match/);
});

test('explains an unknown template', () => rejects({ template: 'nope' }, /Available: guestbook/));

test('stops when the node is unreachable', () => rejects({ rpc: 'http://127.0.0.1:1' }, /Could not reach/));

test('rejects a folder with files', async () => {
  await mkdir(path.join(cwd, 'my-app'));
  await writeFile(path.join(cwd, 'my-app', 'keep.txt'), 'mine');
  await rejects({}, /not empty/);
  assert.equal(await readFile(path.join(cwd, 'my-app', 'keep.txt'), 'utf8'), 'mine');
});

test('rejects unsafe folders', async () => {
  for (const folder of ['..', '../out', 'a/b', 'a\\b', '/tmp/x', 'C:\\x', '.git', 'con', '', 'a;b', '$(x)', '-rf']) {
    await rejects({ folder }, /plain name/);
  }
});

test('rejects bad options', async () => {
  await rejects({ template: '../x' }, /template/);
  await rejects({ accent: 'red;' }, /hex color/);
  await rejects({ title: ' ' }, /title/);
  await rejects({ title: 'a\nb' }, /title/);
  await rejects({ address: 'g1nope' }, /address/);
  await rejects({ network: 'toString' }, /Unknown network/);
});

test('rejects file names that escape the folder', async () => {
  files = { ...files, '../evil.js': 'x' };
  hash = await hashSource(Object.entries(files).map(([name, body]) => ({ name, body: bytes(body) })));
  await rejects({}, /unsafe file name/);
});

test('ownModule needs a module line', () => {
  assert.throws(() => ownModule('gno = "0.9"', 'gno.land/r/x/y'), UserError);
});

test('every template has a contract and a starter app', async () => {
  const { TEMPLATES } = await import('../scripts/admin.mjs');
  for (const slug of Object.keys(TEMPLATES)) {
    await access(new URL(`../contracts/${slug}/${slug}.gno`, import.meta.url));
    await access(new URL(`../starter/apps/${slug}.tsx`, import.meta.url));
  }
});
