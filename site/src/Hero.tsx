import { Component, lazy, Suspense, useState, type ReactNode } from 'react';
import { copyCommand, templates } from './config';
import { CopyCommand } from './Copy';
import { navigate } from './router';

const Loaf = lazy(() => import('./Loaf'));

/** Phones, reduced motion and browsers without WebGL get the still image. */
const wants3D = () =>
  window.matchMedia('(min-width: 1024px) and (hover: hover) and (prefers-reduced-motion: no-preference)').matches;

class StillOnError extends Component<{ still: ReactNode; children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError = () => ({ failed: true });
  render() {
    return this.state.failed ? this.props.still : this.props.children;
  }
}

export function Hero({ counts }: { counts: Record<string, number | undefined> }) {
  const [active, setActive] = useState<string | null>(null);
  const [live3D] = useState(wants3D);
  const still = <img src="/loaf.webp" alt="" width="648" height="520" className="size-full object-contain" />;
  const open = (slug: string) => {
    if (templates.find((item) => item.slug === slug)?.ready) navigate(`/templates/${slug}`);
  };

  return (
    <section className="shell grid grid-cols-[minmax(0,1fr)] items-center lg:min-h-[calc(100svh-58px)] lg:grid-cols-[528px_1fr] lg:pr-6 lg:pl-[88px]">
      <div className="order-2 min-w-0 lg:order-1">
        <h1 className="font-serif text-[52px] leading-[54px] tracking-[-0.96px] lg:text-[96px] lg:leading-[96px]">
          Copy a live app. <span className="text-oven">Make it yours.</span>
        </h1>
        <p className="mt-4 max-w-[480px] text-lg leading-7 text-soft">
          Try an app running on Gno.land, then copy its exact <span className="whitespace-nowrap">on-chain</span> code into your own project.
        </p>
        <div className="mt-8 flex flex-col items-stretch gap-3 sm:items-start">
          <a href="#try" className="flex h-12 flex-none items-center justify-center rounded-2xl bg-oven px-5 font-semibold text-[#0a0a0a] transition-colors duration-200 hover:bg-oven-hover">
            Try it now
          </a>
          <CopyCommand command={copyCommand('guestbook')} className="w-full" />
        </div>
      </div>

      <div className="order-1 min-w-0 lg:order-2">
        <div className="relative mx-auto h-[240px] max-w-[648px] lg:h-[520px]">
          {live3D ? (
            <StillOnError still={still}>
              <Suspense fallback={null}>
                <Loaf active={active} onActive={setActive} onOpen={open} />
              </Suspense>
            </StillOnError>
          ) : (
            still
          )}
        </div>
        <ul className="mx-auto mb-8 grid max-w-[480px] grid-cols-3 lg:mb-0" onMouseLeave={() => setActive(null)}>
          {templates.map(({ slug, name, ready, unit }) => {
            const count = counts[slug];
            return (
              <li key={slug} onMouseEnter={() => setActive(slug)}>
                <button
                  disabled={!ready}
                  onClick={() => open(slug)}
                  onFocus={() => setActive(slug)}
                  onBlur={() => setActive(null)}
                  data-active={active === slug || undefined}
                  className="group min-h-14 w-full rounded-lg text-center disabled:cursor-default"
                >
                  <span className="block transition-colors duration-200 group-data-active:text-oven">{name}</span>
                  <span className="block text-sm text-soft">
                    {!ready ? 'Coming next' : count === undefined ? 'Open the app' : `${count} ${unit}${count === 1 ? '' : 's'}`}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
