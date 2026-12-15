// Runs the site in a real browser against a fake node and a fake Adena wallet.
// Needs the dev server: npm run dev -- --port 5173. Set BROWSER_CHANNEL to chrome if Edge is missing.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { after, before, beforeEach, test } from 'node:test';
import { chromium } from 'playwright-core';
import { hashSource } from '../../lib/source.js';

const SITE = process.env.SITE_URL ?? 'http://localhost:5173';
const PKG = 'gno.land/r/test/guestbook';
const ADDRESS = 'g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5';
const SLUGS = ['guestbook', 'poll', 'members'];
const read = (slug) => {
  const dir = new URL(`../../contracts/${slug}/`, import.meta.url);
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map(({ name }) => name)
    .sort()
    .map((name) => ({ name, body: readFileSync(new URL(name, dir)) }));
};
const sources = Object.fromEntries(SLUGS.map((slug) => [slug, read(slug)]));
const files = sources.guestbook;

let browser, page, node;

before(async () => {
  browser = await chromium.launch(
    process.env.BROWSER_PATH ? { executablePath: process.env.BROWSER_PATH } : { channel: process.env.BROWSER_CHANNEL ?? 'msedge' },
  );
});
after(() => browser.close());

function answer({ method, params }) {
  if (method === 'status') return { sync_info: { latest_block_height: String(node.height) } };
  const data = Buffer.from(params.data, 'base64').toString();
  const slug = SLUGS.find((name) => data === `gno.land/r/test/${name}` || data.startsWith(`gno.land/r/test/${name}/`) || data.startsWith(`gno.land/r/test/${name}:`));
  let text;
  if (params.path === 'vm/qrender' && slug) {
    const path = data.slice(data.indexOf(':') + 1);
    if (slug === 'guestbook') text = JSON.stringify({ total: node.entries.length, page: 1, pages: 1, entries: node.entries });
    if (slug === 'poll') {
      const vote = path.match(/^vote\/(\d+)\//);
      text = vote ? JSON.stringify({ option: node.votes[vote[1]] ?? -1 }) : JSON.stringify({ total: node.polls.length, page: 1, pages: 1, height: node.height, polls: node.polls });
    }
    if (slug === 'members') {
      text = path.startsWith('who/') ? JSON.stringify(node.members.find((member) => member.address === path.slice(4)) ?? null) : JSON.stringify({ total: node.members.length, page: 1, pages: 1, members: node.members });
    }
  } else if (params.path === 'vm/qrender') {
    const templates = SLUGS.map((name) => ({ slug: name, version: '1.0.0', path: `gno.land/r/test/${name}`, hash: node.hashes[name], summary: 'x', height: 1 }));
    text = JSON.stringify({ total: templates.length, page: 1, pages: 1, templates });
  } else {
    const name = SLUGS.find((item) => data === `gno.land/r/test/${item}`);
    if (name) text = sources[name].map((file) => file.name).join('\n');
    else {
      const [, item, file] = data.match(/^gno\.land\/r\/test\/(\w+)\/(.+)$/);
      text = sources[item].find(({ name: fileName }) => fileName === file).body;
    }
  }
  return { response: { ResponseBase: { Data: Buffer.from(text).toString('base64') } } };
}

beforeEach(async (context) => {
  const hashes = Object.fromEntries(await Promise.all(SLUGS.map(async (slug) => [slug, await hashSource(sources[slug])])));
  node = {
    up: true,
    height: 100,
    entries: [{ id: 1, author: ADDRESS, message: '<b>hello</b>', height: 9 }],
    polls: [{ id: 1, author: ADDRESS, question: 'Rye or spelt?', options: ['Rye', 'Spelt'], counts: [1, 0], created: 10, closes: 500, closed: false }],
    votes: {},
    members: [{ address: ADDRESS, name: 'oven', joined: 5 }],
    hashes,
    set hash(value) {
      this.hashes.guestbook = value;
    },
  };
  const session = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce', permissions: ['clipboard-read', 'clipboard-write'] });
  page = await session.newPage();
  await page.route(/26657|rpc\./, (route) => {
    if (!node.up) return route.abort();
    const body = JSON.stringify({ jsonrpc: '2.0', id: 1, result: answer(route.request().postDataJSON()) });
    return route.fulfill({ body, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' } });
  });
  context.after?.(() => session.close());
});

/** Installs a wallet that records calls and answers with `result`. */
const wallet = (result, chainId = 'dev') =>
  page.addInitScript(
    ([address, reply, chain]) => {
      const calls = (window.calls = []);
      const ok = (data = {}) => ({ code: 0, status: 'success', type: 'OK', message: '', data });
      window.adena = {
        AddEstablish: async () => ({ code: 4001, status: 'failure', type: 'ALREADY_CONNECTED', message: '', data: {} }),
        GetAccount: async () => ok({ address, chainId: chain }),
        SwitchNetwork: async (id) => {
          calls.push(['switch', id]);
          chain = id;
          return ok();
        },
        DoContract: async (request) => {
          calls.push(['contract', request.messages[0]]);
          return reply;
        },
      };
    },
    [ADDRESS, result, chainId],
  );
const success = { code: 0, status: 'success', type: 'TRANSACTION_SUCCESS', message: '', data: { hash: 'abc+/123456789=', height: '100' } };
const see = (text) => page.getByText(text).first().waitFor({ timeout: 8000 });
const sign = async (text) => {
  await page.getByLabel('Your message').fill(text);
  await page.getByRole('button', { name: /^Sign( on-chain)?$/ }).click();
};

test('signs without a wallet and labels it as a simulation', async () => {
  await page.goto(SITE);
  await see('<b>hello</b>');
  await sign('Hi there');
  await see('Hi there');
  await see('Simulation, not saved on-chain');
  await page.locator('[data-active] >> text=crumb.Clean').waitFor();
});

test('rejects empty and long messages', async () => {
  await page.goto(SITE);
  await see('<b>hello</b>');
  await sign('  ');
  await see('Write a message first.');
  await sign('a'.repeat(281));
  await see('Shorten your message');
});

test('keeps the tab in the URL and supports arrow keys', async () => {
  await page.goto(`${SITE}/templates/guestbook`);
  await page.getByRole('tab', { name: 'preview' }).focus();
  await page.keyboard.press('ArrowRight');
  await page.waitForURL(/\?tab=code$/);
  await see('func Sign(');
  await page.reload();
  assert.equal(await page.getByRole('tab', { name: 'code' }).getAttribute('aria-selected'), 'true');
});

test('copies the command', async () => {
  await page.goto(`${SITE}/templates/guestbook`);
  await page.getByRole('button', { name: 'Copy' }).click();
  await see('Copied');
  assert.match(await page.evaluate(() => navigator.clipboard.readText()), /^npx github:[\w-]+\/[\w-]+ new guestbook my-guestbook/);
});

test('verifies the source, and reports a mismatch', async () => {
  await page.goto(`${SITE}/templates/guestbook`);
  await see('Matches on-chain source');
  node.hash = '0'.repeat(64);
  await page.getByRole('button', { name: 'Verify now' }).click();
  await see('The hash does not match the catalog');
});

test('stays usable when the node is down', async () => {
  node.up = false;
  await page.goto(`${SITE}/templates/guestbook`);
  await see(/The network did not answer|Cached at block/);
  node.up = true;
  await page.getByRole('button', { name: 'Verify now' }).click();
  await see('Matches on-chain source');
});

test('sends a real contract call through Adena', async () => {
  await wallet(success, 'other-chain');
  await page.goto(SITE);
  await page.getByRole('button', { name: 'Connect wallet' }).click();
  node.entries.unshift({ id: 2, author: ADDRESS, message: 'From Adena', height: 100 });
  await sign('From Adena');
  await see('Confirmed on-chain');
  await see('From Adena');
  assert.deepEqual(await page.evaluate(() => window.calls), [
    ['switch', 'dev'],
    ['contract', { type: '/vm.m_call', value: { caller: ADDRESS, send: '', pkg_path: PKG, func: 'Sign', args: ['From Adena'] } }],
  ]);
});

for (const [type, text] of [['TRANSACTION_REJECTED', 'Nothing was sent'], ['TRANSACTION_FAILED', 'please wait 3 more blocks']]) {
  test(`explains ${type}`, async () => {
    await wallet({ code: 4000, status: 'failure', type, message: 'x', data: { log: 'panic: please wait 3 more blocks\n' } });
    await page.goto(SITE);
    await page.getByRole('button', { name: 'Connect wallet' }).click();
    await sign('Keep me');
    await see(text);
    assert.equal(await page.getByLabel('Your message').inputValue(), 'Keep me');
  });
}

test('explains a missing wallet', async () => {
  await page.goto(SITE);
  await page.getByRole('button', { name: 'Connect wallet' }).click();
  await see('Adena is not installed');
});

test('votes in a poll without a wallet, labelled as a simulation', async () => {
  await page.goto(`${SITE}/templates/poll`);
  await see('Rye or spelt?');
  await page.getByRole('button', { name: /^Rye/ }).click();
  await see('Your vote is a simulation, not saved on-chain');
  await see('2 votes');
});

test('checks poll options before sending', async () => {
  await page.goto(`${SITE}/templates/poll`);
  await see('Rye or spelt?');
  await page.getByLabel('Ask a question').fill('Which day?');
  await page.getByLabel('Option 1').fill('Friday');
  await page.getByRole('button', { name: 'Create', exact: true }).click();
  await see('Add at least two options.');
  await page.getByLabel('Option 2').fill('FRIDAY');
  await page.getByRole('button', { name: 'Create', exact: true }).click();
  await see('Each option must be different.');
});

test('votes through Adena with the option index', async () => {
  await wallet(success);
  await page.goto(`${SITE}/templates/poll`);
  await page.getByRole('button', { name: 'Connect wallet' }).click();
  await see('Rye or spelt?');
  await page.getByRole('button', { name: /^Spelt/ }).click();
  await see('Confirmed on-chain');
  const calls = await page.evaluate(() => window.calls);
  assert.deepEqual(calls.at(-1)[1].value, { caller: ADDRESS, send: '', pkg_path: 'gno.land/r/test/poll', func: 'Vote', args: ['1', '1'] });
});

test('joins the member list without a wallet and refuses a taken name', async () => {
  await page.goto(`${SITE}/templates/members`);
  await see('oven');
  await page.getByLabel('Choose a name').fill('oven');
  await page.getByRole('button', { name: 'Join', exact: true }).click();
  await see('That name is taken.');
  await page.getByLabel('Choose a name').fill('dana');
  await page.getByRole('button', { name: 'Join', exact: true }).click();
  await see('You. Simulation, not saved on-chain');
});

test('verifies Poll and Members sources too', async () => {
  for (const slug of ['poll', 'members']) {
    await page.goto(`${SITE}/templates/${slug}`);
    await see('Matches on-chain source');
  }
});
