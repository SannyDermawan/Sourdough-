import { readJSON } from '../starter/web/src/chain.js';

// Where the Sourdough catalog is deployed on each network. Filled in after deployment.
export const CATALOGS = {
  'onyx-1': 'gno.land/r/g1c4vr436thqf0rz0m6fakgv5u8l7djyal29qszf/sourdough/catalog',
  'gnoland-1': '',
  dev: 'gno.land/r/g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5/sourdough/catalog',
};

export class UnknownTemplate extends Error {}

/**
 * Finds the latest version of a template.
 * @returns {Promise<{ slug: string, version: string, path: string, hash: string, summary: string, height: number }>}
 */
export async function findTemplate(rpc, catalogPath, slug) {
  const known = [];
  for (let page = 1, pages = 1; page <= pages; page++) {
    const result = await readJSON(rpc, catalogPath, `json/${page}`);
    pages = result.pages;
    const match = result.templates.find((template) => template.slug === slug);
    if (match) return match;
    known.push(...result.templates.map((template) => template.slug));
  }
  throw new UnknownTemplate(`Unknown template "${slug}". Available: ${known.join(', ') || 'none yet'}.`);
}
