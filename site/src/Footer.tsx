import { CATALOGS } from '../../lib/catalog.js';
import { REPO, templates } from './config';
import { Logo } from './icons';
import { useNetwork } from './network';
import { Link } from './router';

const repo = `https://github.com/${REPO}`;

type Item = { label: string; href: string; internal?: boolean };

function Column({ title, items }: { title: string; items: Item[] }) {
  return (
    <div>
      <p className="label text-muted">{title}</p>
      <ul className="mt-4 grid gap-1">
        {items.map(({ label, href, internal }) => (
          <li key={label}>
            {internal ? (
              <Link href={href} className="inline-flex min-h-9 items-center text-[15px] text-soft transition-colors duration-200 hover:text-ink">
                {label}
              </Link>
            ) : (
              <a
                href={href}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-9 items-center gap-1 text-[15px] text-soft transition-colors duration-200 hover:text-ink"
              >
                {label}
                <span aria-hidden className="text-muted">↗</span>
              </a>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Footer() {
  const { network } = useNetwork();
  const catalog = CATALOGS[network.id as keyof typeof CATALOGS];
  const columns: { title: string; items: Item[] }[] = [
    {
      title: 'Templates',
      items: [
        ...templates.map(({ slug, name }) => ({ label: name, href: `/templates/${slug}`, internal: true })),
        { label: 'All templates', href: '/templates', internal: true },
      ],
    },
    {
      title: 'Project',
      items: [
        { label: 'Source code', href: repo },
        { label: 'How the hash check works', href: `${repo}/blob/main/docs/HASH.md` },
        { label: 'Report a problem', href: `${repo}/issues` },
        { label: 'MIT license', href: `${repo}/blob/main/LICENSE` },
      ],
    },
    {
      title: 'Build on Gno.land',
      items: [
        { label: 'Gno.land docs', href: 'https://docs.gno.land' },
        { label: 'Adena wallet', href: 'https://www.adena.app' },
        { label: 'Testnet faucet', href: 'https://faucet.gno.land' },
        { label: 'Gnome Tavern hackathon', href: 'https://dorahacks.io/hackathon/gnome-tavern/detail' },
      ],
    },
  ];

  return (
    <footer className="border-t border-line bg-panel/80">
      <div className="shell grid gap-12 py-16 md:py-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
        <div className="max-w-[360px]">
          <Link href="/" className="inline-flex h-11 items-center gap-2 text-lg font-semibold tracking-[-0.4px]">
            <Logo className="size-5 text-oven" />
            Sourdough
          </Link>
          <p className="mt-3 text-[15px] leading-6 text-soft">
            Live Gno.land apps you can try, verify and copy into your own project with one command.
          </p>
          <p className="mt-6 inline-flex items-center gap-2 rounded-full border border-line px-3 py-1.5 text-xs text-soft">
            <span aria-hidden className={`size-1.5 rounded-full ${catalog ? 'bg-good' : 'bg-wait'}`} />
            {catalog ? (
              <a href={`${network.web}/${catalog.replace(/^gno\.land\//, '')}`} target="_blank" rel="noreferrer" className="hover:text-ink">
                Catalog live on {network.name}
              </a>
            ) : (
              <>Catalog not deployed on {network.name} yet</>
            )}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-10 sm:grid-cols-3">
          {columns.map((column) => <Column key={column.title} {...column} />)}
        </div>
      </div>
      <div className="border-t border-line">
        <div className="shell flex flex-col gap-2 py-6 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 Sanny Dermawan. Open source under the MIT license.</p>
          <p>An independent project, not affiliated with Gno.land. Not audited.</p>
        </div>
      </div>
    </footer>
  );
}
