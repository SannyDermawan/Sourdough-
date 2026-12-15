import { useEffect, useRef, useState } from 'react';
import { SectionHead } from './SectionHead';

const STAGES = [
  {
    title: 'Try the live app',
    text: 'Every template runs on Gno.land. What you click on this site sends real transactions, or says plainly that it is a simulation.',
    detail: 'Adena signs. The contract checks. The chain keeps it.',
  },
  {
    title: 'Check the source',
    text: 'Your browser reads each file from the node and hashes it. The result has to equal the hash registered in the catalog.',
    detail: 'SHA-256 over every file, in a fixed order.',
  },
  {
    title: 'Copy and deploy',
    text: 'One command copies the same files, checks the same hash and writes a starter web app. One script deploys it under your address.',
    detail: 'Your key, your package path, your app.',
  },
];

/** Three steps. On wide screens the panel stays in view while the steps scroll past; the page scrolls normally. */
export function HowItWorks() {
  const [active, setActive] = useState(0);
  const items = useRef<(HTMLLIElement | null)[]>([]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) if (entry.isIntersecting) setActive(Number((entry.target as HTMLElement).dataset.index));
      },
      { rootMargin: '-45% 0px -45% 0px' },
    );
    items.current.forEach((item) => item && observer.observe(item));
    return () => observer.disconnect();
  }, []);

  return (
    <section className="shell py-24 md:py-32">
      <SectionHead kicker="Three steps" title="How it works" />
      <div className="mt-10 grid gap-10 lg:grid-cols-2">
        <ol className="grid gap-6 lg:gap-[22vh] lg:py-[12vh]">
          {STAGES.map((stage, index) => (
            <li
              key={stage.title}
              ref={(item) => {
                items.current[index] = item;
              }}
              data-index={index}
              data-active={active === index || undefined}
              className="glass rounded-[14px] border p-5 transition-colors duration-300 lg:border-transparent lg:bg-none lg:bg-transparent lg:shadow-none lg:p-0 lg:opacity-40 lg:data-active:opacity-100"
            >
              <p className="font-mono text-sm text-oven">0{index + 1}</p>
              <h3 className="mt-2 text-2xl leading-8">
                <button
                  onClick={() => items.current[index]?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })}
                  className="text-left hover:text-oven"
                >
                  {stage.title}
                </button>
              </h3>
              <p className="mt-3 max-w-[480px] text-[17px] leading-7 text-soft">{stage.text}</p>
              <p className="mt-3 text-sm text-muted lg:hidden">{stage.detail}</p>
            </li>
          ))}
        </ol>
        <div className="hidden lg:block">
          <div className="sticky top-[calc(50vh-160px)] relative h-[320px] glass rounded-3xl border p-8">
            <div className="flex gap-2">
              {STAGES.map((stage, index) => (
                <span
                  key={stage.title}
                  className={`h-1 flex-1 rounded-full transition-colors duration-300 ${index <= active ? 'bg-oven' : 'bg-line-strong'}`}
                />
              ))}
            </div>
            <Visual stage={active} />
            <p className="absolute right-8 bottom-8 left-8 text-sm text-soft">{STAGES[active].detail}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

function Visual({ stage }: { stage: number }) {
  const rows =
    stage === 0
      ? [
          ['Sign("Hello from the oven")', 'text-ink'],
          ['waiting for Adena', 'text-wait'],
          ['confirmed in a block', 'text-good'],
        ]
      : stage === 1
        ? [
            ['guestbook.gno   hashed', 'text-ink'],
            ['render.gno      hashed', 'text-ink'],
            ['matches the catalog', 'text-good'],
          ]
        : [
            ['npx github:... new guestbook my-guestbook', 'text-ink'],
            ['[5/5] Set the package path, title and accent', 'text-soft'],
            ['bash scripts/deploy.sh onyx-1 mykey', 'text-oven'],
          ];
  return (
    <ul key={stage} className="mt-10 grid gap-3 font-mono text-[14px] leading-6">
      {rows.map(([text, color], index) => (
        <li key={index} style={{ animationDelay: `${index * 120}ms` }} className={`fade-up ${color}`}>
          {text}
        </li>
      ))}
    </ul>
  );
}
