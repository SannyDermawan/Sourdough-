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

export const templates = [
  { slug: 'guestbook', name: 'Guestbook', summary: 'Leave a message that lives on-chain.', ready: true, unit: 'message' },
  { slug: 'poll', name: 'Poll', summary: 'One address, one vote, final when the poll closes.', ready: true, unit: 'poll' },
  { slug: 'members', name: 'Members', summary: 'A public list that members manage themselves.', ready: true, unit: 'member' },
];

export type CopyOptions = { folder?: string; title?: string; accent?: string };

/** The command a visitor runs to copy a template. Only adds the options that differ from the defaults. */
export function copyCommand(slug: string, network = 'onyx-1', { folder, title, accent }: CopyOptions = {}) {
  const parts = ['npx', `github:${REPO}`, 'new', slug, folder || `my-${slug}`];
  if (network !== 'onyx-1') parts.push('--network', network);
  if (title) parts.push('--title', `"${title}"`);
  if (accent && accent.toUpperCase() !== '#FF7A1A') parts.push('--accent', `"${accent.toUpperCase()}"`);
  return parts.join(' ');
}
