import { useCallback, useEffect, useState } from 'react';
import { CATALOGS, findTemplate } from '../../lib/catalog.js';
import { hashSource, readSource } from '../../lib/source.js';
import { latestHeight, readJSON } from '../../starter/web/src/chain.js';
import { useNetwork } from './network';
import saved from './snapshot.json';

type Entry = Awaited<ReturnType<typeof findTemplate>>;
type Snapshot = { height: number; entry: Entry; files: Record<string, string>; data: any };

export type Template = {
  state: 'loading' | 'live' | 'cached' | 'down';
  height: number;
  entry?: Entry;
  files: { name: string; text: string }[];
  /** Files hashed so far. */
  checks: { name: string; size: number; sha256: string }[];
  expected: number;
  /** Computed in this browser. Empty until the check is done. */
  hash: string;
  total?: number;
};

const START: Template = { state: 'loading', height: 0, files: [], checks: [], expected: 0, hash: '' };
const snapshots = saved as Record<string, Record<string, Snapshot>>;

/** Reads a template from the chain and hashes its source in the browser. */
export function useTemplate(slug: string) {
  const { network } = useNetwork();
  const [template, setTemplate] = useState<Template>(START);
  const [run, setRun] = useState(0);
  const snapshot = snapshots[network.id]?.[slug];

  useEffect(() => {
    let current = true;
    const update = (change: Partial<Template>) => current && setTemplate((old) => ({ ...old, ...change }));
    // Keep what is on screen while a repeated check runs.
    update(run ? { state: 'loading', checks: [], expected: 0, hash: '' } : START);
    (async () => {
      try {
        const catalog = CATALOGS[network.id as keyof typeof CATALOGS];
        const [entry, height] = await Promise.all([findTemplate(network.rpc, catalog, slug), latestHeight(network.rpc)]);
        update({ entry, height });
        void readJSON(network.rpc, entry.path, 'json').then(({ total }) => update({ total }), () => {});
        const files = await readSource(network.rpc, entry.path, (file, _index, expected) => {
          if (current) setTemplate((old) => ({ ...old, expected, checks: [...old.checks, file] }));
        });
        const decoder = new TextDecoder();
        update({ state: 'live', files: files.map(({ name, body }) => ({ name, text: decoder.decode(body) })), hash: await hashSource(files) });
      } catch {
        if (!snapshot) return update({ state: 'down' });
        const files = Object.entries(snapshot.files).map(([name, text]) => ({ name, text }));
        update({ ...START, state: 'cached', height: snapshot.height, entry: snapshot.entry, files });
      }
    })();
    return () => {
      current = false;
    };
  }, [network, slug, run, snapshot]);

  return { template, snapshot, network, reload: useCallback(() => setRun((count) => count + 1), []) };
}

export type TemplateSource = ReturnType<typeof useTemplate>;
