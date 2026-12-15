import { copyCommand, templates } from './config';
import { CopyCommand } from './Copy';
import { Link } from './router';
import { Sky } from './Starfield';

/** One line on what each template is, for the cards under the headline. */
const BLURB: Record<string, string> = {
  guestbook: 'Sign a message',
  poll: 'Vote once',
  members: 'Join the list',
};

export function Hero({ counts }: { counts: Record<string, number | undefined> }) {
  return (
    <section className="relative isolate -mt-[58px] flex min-h-[100svh] flex-col overflow-hidden pt-[58px]">
      <Sky priority className="absolute inset-0 -z-10 size-full object-cover object-[50%_70%]" />
      {/* A dark wash in the middle and at both ends keeps the words readable over the sky. */}
      <div aria-hidden className="hero-scrim absolute inset-0 -z-10" />

      <div className="shell flex flex-1 flex-col items-center justify-center py-16 text-center">
        <p className="label mb-6 text-ink/80">Gno.land templates · try · verify · copy</p>
        <h1 className="display max-w-[980px] pb-2 text-[46px] leading-[1.04] md:text-[84px]">
          Copy a live app.
          <span className="block">Make it yours.</span>
        </h1>
        <p className="mt-6 max-w-[520px] text-lg leading-7 text-ink/85">
          Try an app running on Gno.land, then copy its exact <span className="whitespace-nowrap">on-chain</span> code into your own project.
        </p>
        <a
          href="#try"
          className="mt-9 flex h-12 items-center justify-center rounded-full border border-ink/70 px-8 text-[15px] font-semibold tracking-[0.12em] uppercase backdrop-blur-[2px] transition-colors duration-200 hover:bg-ink hover:text-page"
        >
          Try it now
        </a>
        <CopyCommand command={copyCommand('guestbook')} className="mt-5 w-full max-w-[560px] text-left" />
      </div>

      <ul aria-label="Templates" className="shell grid grid-cols-3 gap-2 pb-8 md:mx-auto md:max-w-[760px] md:gap-4 md:pb-14">
        {templates.map(({ slug, name, ready, unit }) => {
          const count = counts[slug];
          return (
            <li key={slug}>
              <Link
                href={`/templates/${slug}`}
                className="glass group flex h-full flex-col items-center rounded-2xl border px-2 py-3 text-center transition-colors duration-200 hover:border-oven/50 md:px-4 md:py-4"
              >
                <span className="flex items-center gap-2 font-semibold">
                  <span aria-hidden className="size-1.5 rounded-full bg-oven shadow-[0_0_10px_2px_rgb(91_155_255/0.8)]" />
                  {name}
                </span>
                <span className="mt-1 hidden text-sm text-soft md:block">{BLURB[slug]}</span>
                <span className="mt-1 text-xs text-muted md:text-sm">
                  {!ready ? 'Coming next' : count === undefined ? 'Open the app' : `${count} ${unit}${count === 1 ? '' : 's'}`}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
