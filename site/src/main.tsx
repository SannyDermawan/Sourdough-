import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../../starter/web/src/app.css';
import { copyCommand, REPO, templates } from './config';
import { CopyCommand } from './Copy';
import { Footer } from './Footer';
import { Header } from './Header';
import { Hero } from './Hero';
import { HowItWorks } from './HowItWorks';
import './index.css';
import { MakeItYours } from './MakeItYours';
import { NetworkProvider, useNetwork } from './network';
import { Link, useUrl } from './router';
import { Starfield } from './Starfield';
import { Proof, TemplatePage, type Slug } from './TemplatePage';
import { TemplateCards, TemplateGrid } from './Templates';
import { TryIt } from './TryIt';
import { useTemplate } from './useTemplate';
import { SectionHead } from './SectionHead';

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
      <section className="shell py-24 md:py-32">
        <SectionHead kicker="Verify" title="Check before you copy">
          Your browser reads the guestbook files straight from the node, hashes them and compares the result with the hash
          registered in the catalog. The command line runs the same check before it writes a single file.
        </SectionHead>
        <div className="mx-auto mt-10 max-w-[520px]">
          <Proof source={sources.guestbook} />
          <p className="mt-5 text-center text-[15px] leading-6 text-muted">
            A match means the code you copy is the code that is running. It is not a security review.
          </p>
        </div>
      </section>
      <section className="shell pt-12 pb-24 text-center md:pb-40">
        <p className="label text-oven">Start</p>
        <h2 className="display mt-4 pb-2 text-[42px] leading-[1.04] md:text-[76px]">
          Start from something <span className="text-galaxy inline-block pb-2">that already works.</span>
        </h2>
        <CopyCommand command={copyCommand('guestbook', network.id)} className="mx-auto mt-10 max-w-[600px] text-left" />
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
      <SectionHead as="h1" kicker="Gallery" title="Templates">Live apps you can try, verify and copy.</SectionHead>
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
      <Starfield />
      <Header />
      <Page />
      <Footer />
    </NetworkProvider>
  </StrictMode>,
);
