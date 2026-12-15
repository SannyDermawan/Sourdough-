import { CATALOGS } from '../../lib/catalog.js';
import { NETWORKS } from '../../starter/web/src/chain.js';

/** GitHub "owner/repository". The copy command depends on it. */
export const REPO = 'SannyDermawan/Sourdough-';

/** Networks where the catalog is live. The local chain only appears during development. */
const live = Object.values(NETWORKS).filter(
  ({ id }) => CATALOGS[id as keyof typeof CATALOGS] && (id !== 'dev' || import.meta.env.DEV),
);
/** Before the first deploy no catalog is set; testnet is shown and reads as unavailable. */
export const networks = live.length ? live : [NETWORKS['onyx-1']];

/** estimate: GNOT to deploy a copy, simulated on a local Gno chain at 1 ugnot per 1,000 gas. Mostly the storage deposit. */
export const templates = [
  { slug: 'guestbook', name: 'Guestbook', summary: 'Leave a message that lives on-chain.', ready: true, unit: 'message', estimate: 1.3 },
  { slug: 'poll', name: 'Poll', summary: 'One address, one vote, final when the poll closes.', ready: true, unit: 'poll', estimate: 1.9 },
  { slug: 'members', name: 'Members', summary: 'A public list that members manage themselves.', ready: true, unit: 'member', estimate: 1.8 },
];

export type CopyOptions = { folder?: string; title?: string; accent?: string };

/** The command a visitor runs to copy a template. Only adds the options that differ from the defaults. */
export function copyCommand(slug: string, network = 'onyx-1', { folder, title, accent }: CopyOptions = {}) {
  const parts = ['npx', `github:${REPO}`, 'new', slug, folder || `my-${slug}`];
  if (network !== 'onyx-1') parts.push('--network', network);
  if (title) parts.push('--title', `"${title}"`);
  if (accent && accent.toUpperCase() !== '#5B9BFF') parts.push('--accent', `"${accent.toUpperCase()}"`);
  return parts.join(' ');
}

/** The site's accent color, read from the stylesheet so code and CSS never disagree. */
export const accent = () =>
  getComputedStyle(document.documentElement).getPropertyValue('--color-oven').trim().toUpperCase() || '#5B9BFF';
