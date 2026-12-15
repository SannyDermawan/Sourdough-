import { CATALOGS } from '../../lib/catalog.js';
import { NETWORKS } from '../../starter/web/src/chain.js';

/** GitHub "owner/repository". The copy command depends on it. */
export const REPO = 'SannyDermawan/Sourdough-';

/** Networks where the catalog is live. The local chain only appears during development. */
export const networks = Object.values(NETWORKS).filter(
  ({ id }) => CATALOGS[id as keyof typeof CATALOGS] && (id !== 'dev' || import.meta.env.DEV),
);

export const templates = [
  { slug: 'guestbook', name: 'Guestbook', summary: 'Leave a message that lives on-chain.', ready: true, unit: 'message' },
  { slug: 'poll', name: 'Poll', summary: 'One address, one vote.', ready: false, unit: 'poll' },
  { slug: 'members', name: 'Members', summary: 'A public list that members manage themselves.', ready: false, unit: 'member' },
];

export function copyCommand(slug: string, network = 'onyx-1') {
  const command = `npx github:${REPO} new ${slug} my-${slug}`;
  return network === 'onyx-1' ? command : `${command} --network ${network}`;
}
