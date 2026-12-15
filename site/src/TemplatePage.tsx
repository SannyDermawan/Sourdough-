import { useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import Guestbook from '../../starter/apps/guestbook';
import Members from '../../starter/apps/members';
import Poll from '../../starter/apps/poll';
import { Code } from './Code';
import { accent, copyCommand, templates } from './config';
import { CopyCommand } from './Copy';
import { CheckIcon, DesktopIcon, PhoneIcon, ReloadIcon, TabletIcon } from './icons';
import { navigate, useUrl } from './router';
import { useTemplate, type TemplateSource } from './useTemplate';

export const apps = { guestbook: Guestbook, poll: Poll, members: Members };
export type Slug = keyof typeof apps;
const sizes = [
  { name: 'Desktop', width: 1280, Icon: DesktopIcon },
  { name: 'Tablet', width: 768, Icon: TabletIcon },
  { name: 'Phone', width: 375, Icon: PhoneIcon },
];
const tabs = ['preview', 'code'];

export function TemplatePage({ slug }: { slug: Slug }) {
  const info = templates.find((item) => item.slug === slug)!;
  const App = apps[slug];
  const source = useTemplate(slug);
  const { template, snapshot, network } = source;
  const url = useUrl();
  const tab = url.searchParams.get('tab') === 'code' ? 'code' : 'preview';
  const [size, setSize] = useState(sizes[0]);
  const [version, setVersion] = useState(0);
  const tabList = useRef<HTMLDivElement>(null!);

  const select = (next: string) => navigate(next === 'code' ? '?tab=code' : url.pathname, { replace: true });
  function onTabKey(event: KeyboardEvent) {
    const next = { ArrowLeft: 1 - tabs.indexOf(tab), ArrowRight: 1 - tabs.indexOf(tab), Home: 0, End: 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    select(tabs[next]);
    (tabList.current.children[next] as HTMLElement).focus();
  }

  return (
    <main className="shell pt-10 pb-24 md:pt-16 md:pb-40">
      <p className="label text-oven">Template</p>
      <h1 className="h2 mt-3">{info.name}</h1>
      <p className="mt-3 text-lg leading-7 text-soft">{info.summary}</p>

      <div className="mt-10 flex flex-wrap items-center gap-3">
        <div ref={tabList} role="tablist" aria-label="View" onKeyDown={onTabKey} className="flex rounded-[10px] bg-control p-1">
          {tabs.map((id) => (
            <button
              key={id}
              id={`tab-${id}`}
              role="tab"
              aria-selected={tab === id}
              aria-controls="view"
              tabIndex={tab === id ? 0 : -1}
              onClick={() => select(id)}
              className="h-9 rounded-md px-4 text-sm font-medium text-soft capitalize transition-colors duration-[220ms] hover:text-ink aria-selected:bg-line-strong aria-selected:text-ink"
            >
              {id}
            </button>
          ))}
        </div>
        {tab === 'preview' && (
          <div className="flex rounded-[10px] border border-line p-[3px]">
            {sizes.map((item) => (
              <button
                key={item.name}
                aria-label={`${item.name} width`}
                aria-pressed={size === item}
                onClick={() => setSize(item)}
                className="hidden size-9 items-center justify-center rounded-md text-soft hover:text-ink aria-pressed:bg-control aria-pressed:text-ink md:flex"
              >
                <item.Icon />
              </button>
            ))}
            <button aria-label="Reload the app" onClick={() => setVersion(version + 1)} className="flex size-9 items-center justify-center rounded-md text-soft hover:text-ink">
              <ReloadIcon />
            </button>
          </div>
        )}
        <CopyCommand command={copyCommand(slug, network.id)} className="w-full lg:ml-auto lg:w-[560px]" />
      </div>

      <div className="mt-4 grid items-start gap-8 lg:grid-cols-[1fr_288px]">
        <div id="view" role="tabpanel" aria-labelledby={`tab-${tab}`} className="min-w-0 overflow-hidden lg:min-h-[640px] glass rounded-[14px] border">
          {tab === 'code' ? (
            <Files source={source} />
          ) : (
            <div style={{ maxWidth: size.width }} className="mx-auto p-5 transition-[max-width] duration-[220ms] md:p-10">
              {template.entry ? (
                <App
                  key={`${network.id}-${version}`}
                  config={{ title: info.name, accent: accent(), network: network.id, pkgPath: template.entry.path }}
                  snapshot={snapshot}
                />
              ) : (
                <Waiting source={source} />
              )}
            </div>
          )}
        </div>
        <Proof source={source} estimate={info.estimate} />
      </div>
    </main>
  );
}

function Waiting({ source: { template, reload } }: { source: TemplateSource }) {
  if (template.state !== 'down') return <p className="p-5 text-soft">Reading the chain</p>;
  return (
    <p className="p-5 text-soft">
      The network did not answer.{' '}
      <button onClick={reload} className="h-11 text-ink underline underline-offset-4">Try again</button>
    </p>
  );
}

function Files({ source }: { source: TemplateSource }) {
  const { files } = source.template;
  const [chosen, setChosen] = useState('');
  const file = files.find(({ name }) => name === chosen) ?? files.find(({ name }) => name.endsWith('.gno'));
  if (!file) return <Waiting source={source} />;
  return (
    <div className="grid md:grid-cols-[216px_1fr]">
      <ul className="flex overflow-x-auto border-b border-line p-2 md:flex-col md:border-r md:border-b-0">
        {files.map(({ name }) => (
          <li key={name} className="flex-none">
            <button
              aria-pressed={name === file.name}
              onClick={() => setChosen(name)}
              className="h-11 w-full rounded-lg px-3 text-left text-sm text-soft hover:text-ink aria-pressed:bg-control aria-pressed:text-ink"
            >
              {name}
            </button>
          </li>
        ))}
      </ul>
      <Code key={file.name} text={file.text} label={`Source of ${file.name}`} className="h-[640px] min-w-0" />
    </div>
  );
}

export function Proof({ source: { template, network, reload }, estimate }: { source: TemplateSource; estimate?: number }) {
  const { entry, hash, checks, expected, state, height } = template;
  const matches = hash === entry?.hash;
  return (
    <aside aria-label="On-chain proof" className="glass rounded-[14px] border p-5 text-sm leading-5">
      <h2 className="text-xl leading-[26px]">On-chain proof</h2>
      <dl className="mt-4 grid gap-4">
        <Fact name="Network">{network.name}{height > 0 && `, block ${height}`}</Fact>
        {entry && (
          <>
            <Fact name="Version">{entry.version}</Fact>
            <Fact name="Package path">
              <a href={network.web + entry.path.slice('gno.land'.length)} target="_blank" rel="noreferrer" className="break-all underline decoration-muted underline-offset-4 hover:decoration-ink">
                {entry.path}
              </a>
            </Fact>
            <Fact name="Hash in the catalog"><code className="font-mono text-[13px] break-all">{entry.hash}</code></Fact>
            {estimate && (
              <Fact name="Deploying a copy">
                About {estimate} GNOT, simulated on a local chain. The deploy script simulates again on your network before it asks.
              </Fact>
            )}
          </>
        )}
      </dl>
      <button
        onClick={reload}
        disabled={state === 'loading'}
        className="mt-6 h-11 w-full rounded-2xl border border-line-strong font-semibold transition-colors duration-200 hover:bg-ink hover:text-[#030303] disabled:cursor-progress disabled:opacity-60"
      >
        {state === 'loading' ? 'Verifying' : 'Verify now'}
      </button>
      <ul className="mt-4 grid gap-2">
        {checks.map(({ name, sha256 }) => (
          <li key={name} className="flex items-center gap-2">
            <CheckIcon className="flex-none text-soft" />
            <span className="min-w-0 flex-1 truncate">{name}</span>
            <code className="font-mono text-[13px] text-soft">{sha256.slice(0, 8)}</code>
          </li>
        ))}
      </ul>
      <p role="status" className="mt-4 min-h-10">
        {state === 'loading' && <span className="text-soft">{expected ? `Hashed ${checks.length} of ${expected} files` : 'Reading the catalog'}</span>}
        {state === 'live' && matches && <span className="text-good">Matches on-chain source. Your browser computed the same hash from the files the node served.</span>}
        {state === 'live' && !matches && <span className="text-bad">The hash does not match the catalog. Do not copy this version.</span>}
        {state === 'cached' && <span className="text-wait">Cached at block {height}. Verification needs the network.</span>}
        {state === 'down' && <span className="text-bad">The network did not answer.</span>}
      </p>
    </aside>
  );
}

const Fact = ({ name, children }: { name: string; children: ReactNode }) => (
  <div>
    <dt className="text-soft">{name}</dt>
    <dd className="mt-1">{children}</dd>
  </div>
);
