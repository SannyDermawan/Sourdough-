// Prints the source hash of a deployed package: node scripts/hash.mjs <network> <package path>
import { NETWORKS } from '../starter/web/src/chain.js';
import { hashSource, readSource } from '../lib/source.js';

const [network, pkgPath] = process.argv.slice(2);
if (!NETWORKS[network] || !pkgPath) throw new Error('Usage: node scripts/hash.mjs <network> <package path>');
console.log(await hashSource(await readSource(NETWORKS[network].rpc, pkgPath)));
