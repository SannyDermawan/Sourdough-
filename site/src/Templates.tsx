import { useEffect, useState } from 'react';
import { readJSON } from '../../starter/web/src/chain.js';
import { templates } from './config';
import { Link } from './router';
import type { TemplateSource } from './useTemplate';

type Sources = Record<string, TemplateSource>;
const short = (address: string) => `${address.slice(0, 8)}...${address.slice(-4)}`;

/** The newest few items of a template, read from the chain, or from the saved snapshot when it is down. */
function useLatest({ template, snapshot, network }: TemplateSource) {
  const [data, setData] = useState<any>();
  const path = template.entry?.path;
  useEffect(() => {
    if (!path) return;
    let current = true;
    readJSON(network.rpc, path, 'json/1').then(
      (page) => current && setData(page),
      () => current && setData(snapshot?.data),
    );
    return () => {
      current = false;
    };
  }, [path, network, snapshot]);
  return data;
}

function Preview({ slug, source }: { slug: string; source: TemplateSource }) {
  const data = useLatest(source);
  if (!data) {
    return <p className="text-sm text-soft">{source.template.state === 'down' ? 'The network is unavailable' : 'Reading the chain'}</p>;
  }
  if (slug === 'guestbook') {
    const entry = data.entries?.[0];
    if (!entry) return <p className="text-sm text-soft">No messages yet</p>;
    return (
      <>
        <p dir="auto" className="line-clamp-3 text-[15px] leading-6">{entry.message}</p>
        <p className="mt-2 text-sm text-soft">{short(entry.author)}, block {entry.height}</p>
      </>
    );
  }
  if (slug === 'poll') {
    const poll = data.polls?.[0];
    if (!poll) return <p className="text-sm text-soft">No polls yet</p>;
    const total = poll.counts.reduce((sum: number, count: number) => sum + count, 0);
    return (
      <>
        <p dir="auto" className="line-clamp-2 text-[15px] leading-6">{poll.question}</p>
        <ul className="mt-3 grid gap-1.5">
          {poll.options.slice(0, 3).map((option: string, index: number) => (
            <li key={index} className="relative overflow-hidden rounded-md bg-control px-3 py-1.5 text-sm">
              <span className="absolute inset-y-0 left-0 bg-oven/20" style={{ width: `${total ? (poll.counts[index] / total) * 100 : 0}%` }} />
              <span className="relative flex justify-between gap-3">
                <span className="truncate">{option}</span>
                <span className="text-soft tabular-nums">{poll.counts[index]}</span>
              </span>
            </li>
          ))}
        </ul>
      </>
    );
  }
  const members: { name: string; address: string }[] = data.members ?? [];
  if (!members.length) return <p className="text-sm text-soft">Nobody has joined yet</p>;
  return (
    <ul className="flex flex-wrap gap-2">
      {members.slice(0, 6).map(({ name, address }) => (
        <li key={address} className="rounded-full bg-control px-3 py-1 text-sm">{name}</li>
      ))}
    </ul>
  );
}

export function TemplateCards({ sources }: { sources: Sources }) {
  return (
    <section className="shell py-24 md:py-32">
      <h2 className="h2">Three templates, all live</h2>
      <p className="mt-4 max-w-[560px] text-lg leading-7 text-soft">
        Each one runs on Gno.land right now. Open it, use it, then copy the code that served it.
      </p>
      <TemplateGrid sources={sources} />
    </section>
  );
}

export function TemplateGrid({ sources }: { sources: Sources }) {
  return (
      <ul className="mt-10 grid gap-4 md:grid-cols-3">
        {templates.map(({ slug, name, summary, unit }) => {
          const total = sources[slug].template.total;
          return (
            <li key={slug}>
              <Link
                href={`/templates/${slug}`}
                className="group flex h-full flex-col rounded-[14px] border border-line bg-panel transition-colors duration-200 hover:border-line-strong"
              >
                <div className="min-h-[188px] border-b border-line p-5">
                  <Preview slug={slug} source={sources[slug]} />
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <h3 className="flex items-baseline justify-between gap-3 text-xl leading-[26px]">
                    <span className="transition-colors duration-200 group-hover:text-oven">{name}</span>
                    {total !== undefined && (
                      <span className="text-sm text-soft tabular-nums">
                        {total} {unit}
                        {total === 1 ? '' : 's'}
                      </span>
                    )}
                  </h3>
                  <p className="mt-2 text-[15px] leading-6 text-soft">{summary}</p>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
  );
}
