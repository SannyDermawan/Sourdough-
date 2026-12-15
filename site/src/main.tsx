import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../../starter/web/src/app.css';
import { copyCommand, REPO, templates } from './config';
import { CopyCommand } from './Copy';
import { Header } from './Header';
import { Hero } from './Hero';
import { HowItWorks } from './HowItWorks';
import './index.css';
import { MakeItYours } from './MakeItYours';
import { NetworkProvider, useNetwork } from './network';
import { Link, useUrl } from './router';
import { Proof, TemplatePage, type Slug } from './TemplatePage';
import { TemplateCards, TemplateGrid } from './Templates';
import { TryIt } from './TryIt';
import { useTemplate } from './useTemplate';

function useAllTemplates() {
  return { guestbook: useTemplate('guestbook'), poll: useTemplate('poll'), members: useTemplate('members') };
}

function Landing() {
  const sources = useAllTemplates();
  const { network } = useNetwork();
  const counts = Object.fromEntries(Object.entries(sources).map(([slug, { template }]) => [slug, template.total]));
  return (
    <main>
      <Hero counts={counts} />
      <TryIt source={sources.guestbook} />
      <MakeItYours />
      <HowItWorks />
      <TemplateCards sources={sources} />
      <section className="shell grid gap-10 py-24 md:py-32 lg:grid-cols-[1fr_360px]">
        <div>
          <h2 className="h2">Check before you copy</h2>
          <p className="mt-4 max-w-[560px] text-lg leading-7 text-soft">
            Your browser reads the guestbook files straight from the node, hashes them and compares the result with the hash
            registered in the catalog. The command line runs the same check before it writes a single file.
          </p>
          <p className="mt-4 max-w-[560px] text-[15px] leading-6 text-muted">
            A match means the code you copy is the code that is running. It is not a security review.
          </p>
        </div>
        <Proof source={sources.guestbook} />
      </section>
      <section className="shell pt-12 pb-24 md:pb-40">
        <h2 className="font-serif text-[52px] leading-[54px] tracking-[-0.96px] md:text-[80px] md:leading-[80px]">
          Start from something <span className="text-oven">that already works.</span>
        </h2>
        <CopyCommand command={copyCommand('guestbook', network.id)} className="mt-10 max-w-[600px]" />
        <p className="mt-6 text-soft">
          <Link href="/templates" className="text-ink underline underline-offset-4">See all templates</Link> or read the code on{' '}
          <a href={`https://github.com/${REPO}`} className="text-ink underline underline-offset-4">GitHub</a>.
        </p>
      </section>
    </main>
  );
}

function Gallery() {
  const sources = useAllTemplates();
  return (
    <main className="shell pt-10 pb-24 md:pt-16 md:pb-40">
      <h1 className="h2">Templates</h1>
      <p className="mt-3 max-w-[560px] text-lg leading-7 text-soft">Live apps you can try, verify and copy.</p>
      <TemplateGrid sources={sources} />
    </main>
  );
}

function Page() {
  const { pathname } = useUrl();
  if (pathname === '/') return <Landing />;
  if (pathname === '/templates' || pathname === '/templates/') return <Gallery />;
  const slug = pathname.match(/^\/templates\/([a-z]+)\/?$/)?.[1];
  if (slug && templates.some((item) => item.slug === slug)) return <TemplatePage key={slug} slug={slug as Slug} />;
  return (
    <main className="shell py-40">
      <h1 className="h2">This page does not exist</h1>
      <Link href="/" className="mt-6 inline-flex h-11 items-center underline underline-offset-4">Go to the start page</Link>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <NetworkProvider>
      <Header />
      <Page />
    </NetworkProvider>
  </StrictMode>,
);
