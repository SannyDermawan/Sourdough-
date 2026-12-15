import { useEffect, useState } from 'react';
import { connect, disconnect, errorMessage, useWallet } from '../../starter/web/src/wallet';
import { networks, REPO, templates } from './config';
import { Logo } from './icons';
import { useNetwork } from './network';
import { Link } from './router';

export function Header() {
  const { network, choose } = useNetwork();
  const address = useWallet();
  const [problem, setProblem] = useState('');
  const [menu, setMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  // Clear over the sky at the top; frosted once content scrolls underneath, so the nav never collides with headings.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  async function toggle() {
    setProblem('');
    if (address) return disconnect();
    try {
      await connect(network.id, 'Sourdough');
    } catch (error) {
      setProblem(errorMessage(error));
    }
  }

  return (
    <header className={`sticky top-0 z-20 border-b transition-colors duration-200 ${scrolled ? 'border-line/70 bg-page/80 backdrop-blur-md' : 'border-transparent bg-linear-to-b from-page/70 to-page/0'}`}>
      <div className="shell relative flex h-[58px] items-center gap-6">
        <Link href="/" className="flex h-11 items-center gap-2 text-lg font-semibold tracking-[-0.4px]">
          <Logo className="size-5 text-oven" />
          Sourdough
        </Link>
        <nav className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-8 text-sm text-ink/75 lg:flex">
          <Link href="/templates" className="flex h-11 items-center hover:text-ink">Templates</Link>
          {templates.map(({ slug, name }) => (
            <Link key={slug} href={`/templates/${slug}`} className="flex h-11 items-center hover:text-ink">{name}</Link>
          ))}
          <a href={`https://github.com/${REPO}`} className="flex h-11 items-center hover:text-ink">GitHub</a>
        </nav>
        <label className="ml-auto flex items-center text-sm text-soft">
          <span className="sr-only">Network</span>
          <select
            value={network.id}
            onChange={(event) => {
              disconnect();
              choose(event.target.value);
            }}
            className="h-11 bg-transparent pr-1 hover:text-ink [&>option]:bg-panel"
          >
            {networks.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
          </select>
        </label>
        <button
          onClick={toggle}
          title={address && 'Disconnect'}
          className="hidden h-10 rounded-full border border-line-strong px-4 text-sm font-semibold transition-colors duration-200 hover:bg-ink hover:text-[#030303] md:block"
        >
          {address ? `${address.slice(0, 7)}...${address.slice(-4)}` : 'Connect wallet'}
        </button>
        <button
          aria-expanded={menu}
          aria-controls="phone-menu"
          onClick={() => setMenu(!menu)}
          className="h-11 rounded-full border border-line-strong px-4 text-sm font-semibold lg:hidden"
        >
          {menu ? 'Close' : 'Menu'}
        </button>
      </div>
      {menu && (
        <nav id="phone-menu" className="shell grid border-b border-line bg-page pb-4 lg:hidden" onClick={() => setMenu(false)}>
          <Link href="/templates" className="flex h-12 items-center text-lg">Templates</Link>
          {['guestbook', 'poll', 'members'].map((slug) => (
            <Link key={slug} href={`/templates/${slug}`} className="flex h-11 items-center pl-4 text-soft capitalize">{slug}</Link>
          ))}
          <a href={`https://github.com/${REPO}`} className="flex h-12 items-center text-lg">GitHub</a>
          <p className="pt-2 text-sm text-muted">To send real transactions, open this site on a computer with the Adena extension.</p>
        </nav>
      )}
      {problem && (
        <p role="alert" className="shell pb-2 text-right text-sm text-soft">
          {problem}{' '}
          <button onClick={() => setProblem('')} className="h-11 text-ink underline underline-offset-4">Dismiss</button>
        </p>
      )}
    </header>
  );
}
