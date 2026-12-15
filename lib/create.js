// Creates a project folder from a template that is live on Gno.land.
import { cp, mkdir, readdir, rename, rm, writeFile, mkdtemp } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { NETWORKS, RpcUnavailable } from '../starter/web/src/chain.js';
import { CATALOGS, findTemplate, UnknownTemplate } from './catalog.js';
import { hashSource, readSource } from './source.js';

const STARTER = fileURLToPath(new URL('../starter/', import.meta.url));
const ADDRESS = /^g1[02-9ac-hj-np-z]{38}$/;
const WINDOWS_RESERVED = /^(con|prn|aux|nul|com\d|lpt\d)$/i;

/** A problem the user can fix. Shown without a stack trace. */
export class UserError extends Error {}

export function validate({ template, folder, title, accent, address, network }) {
  if (!/^[a-z0-9-]{1,32}$/.test(template ?? '')) throw new UserError('Choose a template, for example: guestbook');
  if (!/^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(folder ?? '') || WINDOWS_RESERVED.test(folder)) {
    throw new UserError('The folder must be a plain name using letters, numbers, dashes or underscores.');
  }
  if (title !== undefined && (!title.trim() || [...title].length > 60 || /\p{Cc}/u.test(title))) {
    throw new UserError('The title must be 1 to 60 characters on one line.');
  }
  if (accent !== undefined && !/^#[0-9a-fA-F]{6}$/.test(accent)) {
    throw new UserError('The accent must be a hex color such as "#5B9BFF".');
  }
  if (address !== undefined && !ADDRESS.test(address)) {
    throw new UserError('The address must be a Gno.land address that starts with g1.');
  }
  if (!Object.hasOwn(NETWORKS, network)) {
    throw new UserError(`Unknown network "${network}". Use onyx-1 or gnoland-1.`);
  }
}

/** File names come from a node, so they are never trusted as paths. */
function checkFileName(name) {
  if (!/^[A-Za-z0-9][A-Za-z0-9_.-]{0,127}$/.test(name)) throw new UserError(`The node returned an unsafe file name: ${JSON.stringify(name)}`);
}

async function assertFree(target) {
  let entries;
  try {
    entries = await readdir(target);
  } catch (error) {
    if (error.code === 'ENOENT') return false;
    throw new UserError(`${path.basename(target)} already exists and is not a folder.`);
  }
  if (entries.length) throw new UserError(`${path.basename(target)} is not empty. Choose another folder name.`);
  return true;
}

/** Replaces the module path and drops the metadata that the chain added. */
export function ownModule(gnomod, modulePath) {
  const body = gnomod.split(/^\[addpkg\]/m)[0].trimEnd();
  const result = body.replace(/^module\s*=.*$/m, `module = "${modulePath}"`);
  if (!result.includes(`module = "${modulePath}"`)) throw new UserError('gnomod.toml has no module line.');
  return `${result}\n`;
}

/**
 * @param {{ template: string, folder: string, title?: string, accent?: string, address?: string, network?: string, cwd?: string }} options
 * @param {(step: number, text: string) => void} report
 */
export async function create(options, report = () => {}) {
  const { template, folder, title, accent = '#5B9BFF', address, network = 'onyx-1', cwd = process.cwd() } = options;
  validate({ template, folder, title, accent, address, network });
  const chain = { ...NETWORKS[network], rpc: options.rpc ?? NETWORKS[network].rpc };
  const catalog = options.catalog ?? CATALOGS[network];
  if (!catalog) throw new UserError(`The Sourdough catalog is not deployed on ${network} yet.`);
  const target = path.join(cwd, folder);
  const existed = await assertFree(target);

  let entry;
  let files;
  let hash;
  try {
    entry = await findTemplate(chain.rpc, catalog, template);
    report(1, `Read the catalog on ${network}`);
    files = await readSource(chain.rpc, entry.path);
    report(2, `Fetched ${files.length} files from the chain`);
    hash = await hashSource(files);
  } catch (error) {
    if (error instanceof RpcUnavailable) {
      throw new UserError(`${error.message}. Nothing was written. Check your connection and run the command again in a few minutes.`);
    }
    if (error instanceof UnknownTemplate) throw new UserError(error.message);
    throw error;
  }
  if (hash !== entry.hash) {
    throw new UserError(`The source does not match the catalog. Nothing was written.\n  catalog ${entry.hash}\n  source  ${hash}`);
  }
  report(3, `Source hash matches ${hash.slice(0, 4)}...${hash.slice(-3)}`);
  files.forEach(({ name }) => checkFileName(name));

  // Build next to the target, then move it, so a failure never leaves half a project.
  const staging = await mkdtemp(path.join(cwd, '.sourdough-'));
  try {
    await cp(path.join(STARTER, 'web'), path.join(staging, 'web'), { recursive: true });
    await cp(path.join(STARTER, 'scripts'), path.join(staging, 'scripts'), { recursive: true });
    await cp(path.join(STARTER, 'apps', `${template}.tsx`), path.join(staging, 'web/src/App.tsx'));
    await cp(path.join(STARTER, 'package.json'), path.join(staging, 'package.json'));
    await cp(path.join(STARTER, 'gitignore'), path.join(staging, '.gitignore'));
    await mkdir(path.join(staging, 'realm'));

    // The chain requires the last path element to equal the package name, so the folder name goes before it.
    const project = folder.toLowerCase().replace(/[^a-z0-9]/g, '').replace(/^\d+/, '') || 'app';
    const packageName = entry.path.slice(entry.path.lastIndexOf('/') + 1);
    const modulePath = `gno.land/r/${address ?? 'g1youraddress'}/${project}/${packageName}`;
    for (const { name, body } of files) {
      const content = name === 'gnomod.toml' ? ownModule(new TextDecoder().decode(body), modulePath) : body;
      await writeFile(path.join(staging, 'realm', name), content);
    }
    report(4, 'Wrote the realm, tests and web app');

    const config = { title: title?.trim() ?? defaultTitle(template), accent, network, pkgPath: entry.path, original: true };
    await writeFile(path.join(staging, 'web/src/config.json'), `${JSON.stringify(config, null, 2)}\n`);
    const origin = { template, version: entry.version, network, path: entry.path, hash, module: modulePath };
    await writeFile(path.join(staging, 'sourdough.json'), `${JSON.stringify(origin, null, 2)}\n`);
    await writeFile(path.join(staging, 'README.md'), readme(config.title, origin, folder));
    if (existed) await rm(target, { recursive: true });
    await rename(staging, target);
  } catch (error) {
    await rm(staging, { recursive: true, force: true });
    throw error;
  }
  report(5, 'Set the package path, title and accent');
}

const defaultTitle = (slug) => slug[0].toUpperCase() + slug.slice(1);

function readme(title, origin, folder) {
  return `# ${title.replace(/[\\`*_[\]<>#]/g, '\\$&')}

Copied with Sourdough from \`${origin.path}\` on ${origin.network}, version ${origin.version}.

- \`realm/\` is the Gno contract and its tests. The \`.gno\` files are byte for byte what the chain served. Only
  \`gnomod.toml\` was changed, to your own package path.
- \`web/\` is the web app. It comes from the Sourdough repository, not from the chain.
- \`sourdough.json\` records the origin and the verified source hash.

## Run it

\`\`\`sh
npm install
npm run dev
\`\`\`

The app reads the original live contract until you deploy your own.

## Deploy your copy to the testnet

You need [gnokey](https://docs.gno.land/builders/install) and test GNOT from <https://faucet.gno.land>.
On Windows, run this inside WSL.

\`\`\`sh
cd ${folder}
bash scripts/deploy.sh YOUR_KEY_NAME
\`\`\`

The script shows the cost first and asks before it sends anything. Afterwards the web app uses your contract.

The contract has not been audited.
`;
}
