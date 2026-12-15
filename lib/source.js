// Reads package source from a node and computes the Sourdough source hash.
// The format is specified in docs/HASH.md.
import { query } from '../starter/web/src/chain.js';

const hex = (buffer) => [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, '0')).join('');
const sha256 = async (bytes) => hex(await crypto.subtle.digest('SHA-256', bytes));

const compareBytes = (a, b) => {
  const length = Math.min(a.length, b.length);
  for (let i = 0; i < length; i++) if (a[i] !== b[i]) return a[i] - b[i];
  return a.length - b.length;
};

/**
 * Fetches every file of a package.
 * @param {(file: { name: string, size: number, sha256: string }, index: number, total: number) => void} [onFile]
 * @returns {Promise<{ name: string, body: Uint8Array }[]>}
 */
export async function readSource(rpc, pkgPath, onFile) {
  const listing = new TextDecoder().decode(await query(rpc, 'vm/qfile', pkgPath));
  const names = listing.split('\n').filter(Boolean);
  const files = [];
  for (const [index, name] of names.entries()) {
    const body = await query(rpc, 'vm/qfile', `${pkgPath}/${name}`);
    files.push({ name, body });
    onFile?.({ name, size: body.length, sha256: await sha256(body) }, index, names.length);
  }
  return files;
}

/** @param {{ name: string, body: Uint8Array }[]} files */
export async function hashSource(files) {
  const parts = files
    .map(({ name, body }) => ({ name: new TextEncoder().encode(name), body }))
    .sort((a, b) => compareBytes(a.name, b.name))
    .flatMap(({ name, body }) => [name, body]);
  const bytes = new Uint8Array(parts.reduce((sum, part) => sum + 8 + part.length, 0));
  const view = new DataView(bytes.buffer);
  let offset = 0;
  for (const part of parts) {
    view.setBigUint64(offset, BigInt(part.length));
    bytes.set(part, offset + 8);
    offset += 8 + part.length;
  }
  return sha256(bytes);
}
