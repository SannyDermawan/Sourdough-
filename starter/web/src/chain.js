// Read-only access to a Gno.land node. Used by the app, the site and the CLI.

/** @typedef {{ id: string, name: string, rpc: string, web: string, real: boolean }} Network */

/** @type {Record<string, Network>} */
export const NETWORKS = {
  'onyx-1': {
    id: 'onyx-1',
    name: 'Onyx testnet',
    rpc: 'https://rpc.onyx.testnets.gno.land:443',
    web: 'https://onyx.testnets.gno.land',
    real: false,
  },
  'gnoland-1': {
    id: 'gnoland-1',
    name: 'Mainnet',
    rpc: 'https://rpc.gno.land:443',
    web: 'https://gno.land',
    real: true,
  },
  dev: {
    id: 'dev',
    name: 'Local chain',
    rpc: 'http://127.0.0.1:26657',
    web: 'http://127.0.0.1:8888',
    real: false,
  },
};

/** The node could not be reached, as opposed to the node rejecting a query. */
export class RpcUnavailable extends Error {}

const encode = (text) => {
  let binary = '';
  for (const byte of new TextEncoder().encode(text)) binary += String.fromCharCode(byte);
  return btoa(binary);
};
const decode = (base64) => Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));

/** Calls one JSON-RPC method and returns its result. */
export async function call(rpc, method, params = {}) {
  let reply;
  try {
    const response = await fetch(rpc, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    reply = await response.json();
  } catch (cause) {
    throw new RpcUnavailable(`Could not reach ${new URL(rpc).host}`, { cause });
  }
  if (reply.error) throw new Error(reply.error.message);
  return reply.result;
}

/** Runs an ABCI query and returns the raw bytes. */
export async function query(rpc, path, data) {
  const result = await call(rpc, 'abci_query', { path, data: encode(data), height: '0', prove: false });
  const base = result.response.ResponseBase;
  if (base.Error) throw new Error(`${path} failed for ${data}: ${base.Error['@type'] ?? 'unknown error'}`);
  return decode(base.Data ?? '');
}

/** Reads a realm page that returns JSON. */
export async function readJSON(rpc, pkgPath, page) {
  return JSON.parse(new TextDecoder().decode(await query(rpc, 'vm/qrender', `${pkgPath}:${page}`)));
}

export async function latestHeight(rpc) {
  return Number((await call(rpc, 'status')).sync_info.latest_block_height);
}
