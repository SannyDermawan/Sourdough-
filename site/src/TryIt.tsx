import { useEffect, useMemo, useState } from 'react';
import Guestbook from '../../starter/apps/guestbook';
import { Code } from './Code';
import { accent } from './config';
import type { TemplateSource } from './useTemplate';
import { SectionHead } from './SectionHead';

/** What the key lines of Sign do, in order. */
const STEPS = [
  { match: 'crumb.Clean(', text: 'Check that the message is valid' },
  { match: 'lastSign.Get(', text: 'Make sure this address is not signing too often' },
  { match: 'entries.Set(', text: 'Save the message on-chain' },
  { match: 'chain.Emit("Signed"', text: 'Announce the new message' },
];

/** Cuts one top-level function out of a source file. */
function extract(source: string, name: string) {
  const lines = source.split('\n');
  const start = lines.findIndex((line) => line.startsWith(`func ${name}(`));
  if (start < 0) return undefined;
  const end = lines.findIndex((line, index) => index > start && line === '}');
  return { first: start + 1, lines: lines.slice(start, end + 1) };
}

export function TryIt({ source }: { source: TemplateSource }) {
  const { template, snapshot, network } = source;
  const [step, setStep] = useState(-1);
  const file = template.files.find(({ name }) => name === 'guestbook.gno');
  const sign = useMemo(() => file && extract(file.text, 'Sign'), [file]);

  useEffect(() => {
    if (step < 0 || step >= STEPS.length) return;
    const timer = setTimeout(() => setStep(step + 1), 900);
    return () => clearTimeout(timer);
  }, [step]);

  const running = STEPS[step];
  const line = running && sign ? sign.lines.findIndex((text) => text.includes(running.match)) : -1;
  const pkgPath = template.entry?.path;

  return (
    <section id="try" className="shell py-24 md:py-32">
      <SectionHead kicker="Try it" title="Sign the guestbook">
        This app is live on Gno.land. Write something and watch the contract code that handles it.
      </SectionHead>
      <div className="mt-10 grid overflow-hidden glass rounded-3xl border lg:grid-cols-2">
        <div className="min-h-[480px] min-w-0 p-5 md:p-8">
          {pkgPath ? (
            <Guestbook
              key={pkgPath + network.id}
              config={{ title: 'Guestbook', accent: accent(), network: network.id, pkgPath }}
              snapshot={snapshot}
              onAction={(name) => name === 'Sign' && setStep(0)}
            />
          ) : (
            <p className="text-soft">
              {template.state === 'down' ? 'The network is unavailable right now. Reload the page in a few minutes.' : 'Reading the chain'}
            </p>
          )}
        </div>
        <div className="flex min-w-0 flex-col border-t border-line lg:border-t-0 lg:border-l">
          <p className="flex min-h-14 items-center border-b border-line px-5 text-sm text-soft">
            guestbook.gno{sign && (template.state === 'cached' ? `, cached at block ${template.height}` : ', read from the chain')}
          </p>
          {sign ? (
            <Code text={sign.lines.join('\n')} firstLine={sign.first} activeLine={line < 0 ? undefined : sign.first + line} label="Source of the Sign function" className="flex-1" />
          ) : (
            <p className="flex-1 p-5 text-sm text-soft">{template.state === 'down' ? 'Source unavailable' : 'Reading the source'}</p>
          )}
          <p aria-live="polite" className="flex min-h-14 items-center border-t border-line px-5 text-sm text-soft">
            {running ? (
              <span className="text-ink">{running.text}</span>
            ) : step < 0 ? (
              'Sign the book to see these lines at work'
            ) : (
              'That is the whole contract call, and it is yours to copy.'
            )}
          </p>
        </div>
      </div>
    </section>
  );
}
