import { useState, type CSSProperties } from 'react';
import { copyCommand, templates } from './config';
import { CopyCommand } from './Copy';
import { useNetwork } from './network';

const COLORS = ['#FF7A1A', '#3DD68C', '#5EB1FF', '#F5B83D', '#E879F9', '#F0F0F0'];
/** Characters that would need escaping in a shell are left out of the title. */
const cleanTitle = (text: string) => text.replace(/["'`$\\]/g, '').slice(0, 60);
const cleanFolder = (text: string) => text.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 64);

export function MakeItYours() {
  const { network } = useNetwork();
  const [slug, setSlug] = useState('guestbook');
  const [folder, setFolder] = useState('coffee-club');
  const [title, setTitle] = useState('Coffee Club');
  const [accent, setAccent] = useState(COLORS[0]);
  const shownTitle = title.trim() || templates.find((item) => item.slug === slug)!.name;
  const command = copyCommand(slug, network.id, { folder: folder || `my-${slug}`, title: title.trim(), accent });

  return (
    <section className="shell py-24 md:py-32">
      <h2 className="h2">Make it yours</h2>
      <p className="mt-4 max-w-[560px] text-lg leading-7 text-soft">
        Pick a template, a name and a color. The command below copies the verified code with your choices already in it.
      </p>
      <div className="mt-10 grid gap-8 rounded-3xl border border-line bg-panel p-5 md:p-8 lg:grid-cols-[400px_1fr]">
        <div className="grid content-start gap-6">
          <fieldset>
            <legend className="text-sm text-soft">Template</legend>
            <div className="mt-2 flex rounded-[10px] bg-control p-1">
              {templates.map(({ slug: id, name }) => (
                <button
                  key={id}
                  aria-pressed={slug === id}
                  onClick={() => setSlug(id)}
                  className="h-9 flex-1 rounded-md text-sm font-medium text-soft transition-colors duration-[220ms] hover:text-ink aria-pressed:bg-line-strong aria-pressed:text-ink"
                >
                  {name}
                </button>
              ))}
            </div>
          </fieldset>
          <label className="grid gap-2 text-sm text-soft">
            Folder
            <input
              value={folder}
              onChange={(event) => setFolder(cleanFolder(event.target.value))}
              spellCheck={false}
              className="h-11 rounded-lg border border-line-strong bg-raised px-4 font-mono text-[15px] text-ink transition-colors duration-150 hover:border-muted"
            />
          </label>
          <label className="grid gap-2 text-sm text-soft">
            Title
            <input
              value={title}
              onChange={(event) => setTitle(cleanTitle(event.target.value))}
              className="h-11 rounded-lg border border-line-strong bg-raised px-4 text-[15px] text-ink transition-colors duration-150 hover:border-muted"
            />
          </label>
          <fieldset>
            <legend className="text-sm text-soft">Accent</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {COLORS.map((color) => (
                <button
                  key={color}
                  aria-label={color}
                  aria-pressed={accent === color}
                  onClick={() => setAccent(color)}
                  style={{ background: color }}
                  className="size-11 rounded-full ring-offset-4 ring-offset-panel transition-shadow duration-150 aria-pressed:ring-2 aria-pressed:ring-ink"
                />
              ))}
            </div>
          </fieldset>
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <div
            aria-label="Preview of your copy"
            style={{ '--accent': accent } as CSSProperties}
            className="flex-1 rounded-[14px] border border-line bg-black p-5 md:p-8"
          >
            <p className="text-sm text-soft">{folder || `my-${slug}`}/web</p>
            <h3 className="mt-6 font-serif text-[40px] leading-[44px] tracking-[-0.8px]">{shownTitle}</h3>
            <div className="mt-6 h-11 rounded-lg border border-line-strong bg-raised" />
            <div className="mt-4 flex items-center justify-between gap-4">
              <span className="text-sm text-soft">Your address, your package path</span>
              <span style={{ background: accent }} className="inline-flex h-11 items-center rounded-2xl px-5 font-semibold text-[#0a0a0a]">
                {slug === 'guestbook' ? 'Sign' : slug === 'poll' ? 'Create' : 'Join'}
              </span>
            </div>
          </div>
          <CopyCommand command={command} wrap />
        </div>
      </div>
    </section>
  );
}
