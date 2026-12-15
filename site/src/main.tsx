import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../../starter/web/src/app.css';
import { copyCommand } from './config';
import { CopyCommand } from './Copy';
import { Header } from './Header';
import { Hero } from './Hero';
import './index.css';
import { NetworkProvider } from './network';
import { Link, useUrl } from './router';
import { TemplatePage } from './TemplatePage';
import { TryIt } from './TryIt';
import { useTemplate } from './useTemplate';

function Landing() {
  const guestbook = useTemplate('guestbook');
  return (
    <main>
      <Hero counts={{ guestbook: guestbook.template.total }} />
      <TryIt source={guestbook} />
      <section className="shell pb-24 md:pb-40">
        <h2 className="h2">Take the code home</h2>
        <CopyCommand command={copyCommand('guestbook')} className="mt-8 max-w-[600px]" />
      </section>
    </main>
  );
}

function Page() {
  const { pathname } = useUrl();
  if (pathname === '/') return <Landing />;
  if (pathname === '/templates/guestbook') return <TemplatePage slug="guestbook" />;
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
