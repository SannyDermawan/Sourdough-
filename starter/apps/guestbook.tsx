import { useCallback, useEffect, useState, type CSSProperties, type FormEvent } from 'react';
import { latestHeight, NETWORKS, readJSON } from './chain.js';
import { TxNote } from './TxNote';
import type { AppProps } from './types';
import { connect, errorMessage, send, useWallet, type TxStatus } from './wallet';

type Entry = { id: number; author: string; message: string; height: number };
type Page = { total: number; page: number; pages: number; entries: Entry[] };
type Feed = { source: 'loading' | 'live' | 'cached' | 'down'; height: number; data: Page };

const MAX_MESSAGE = 280;
const EMPTY: Page = { total: 0, page: 1, pages: 1, entries: [] };
const short = (address: string) => `${address.slice(0, 8)}...${address.slice(-4)}`;

export default function Guestbook({ config, snapshot, onAction }: AppProps<Page>) {
  const { network, pkgPath, title, accent } = config;
  const { rpc, name: networkName, real } = NETWORKS[network];
  const address = useWallet();
  const [feed, setFeed] = useState<Feed>({ source: 'loading', height: 0, data: EMPTY });
  const [page, setPage] = useState(1);
  const [simulated, setSimulated] = useState<{ id: number; message: string }[]>([]);
  const [text, setText] = useState('');
  const [tx, setTx] = useState<TxStatus>({ state: 'idle' });
  const [problem, setProblem] = useState('');

  const load = useCallback(async () => {
    try {
      const [data, height] = await Promise.all([readJSON(rpc, pkgPath, `json/${page}`), latestHeight(rpc)]);
      setFeed({ source: 'live', height, data });
    } catch {
      setFeed(snapshot ? { source: 'cached', height: snapshot.height, data: snapshot.data } : { source: 'down', height: 0, data: EMPTY });
    }
  }, [rpc, pkgPath, page, snapshot]);

  useEffect(() => {
    void load();
  }, [load]);

  const length = [...text.trim()].length;
  const busy = tx.state === 'preparing' || tx.state === 'waiting' || tx.state === 'sent';

  async function submit(event: FormEvent) {
    event.preventDefault();
    const message = text.trim().replace(/\s+/g, ' ');
    if (!message) return setProblem('Write a message first.');
    if (length > MAX_MESSAGE) return setProblem(`Shorten your message to ${MAX_MESSAGE} characters.`);
    setProblem('');
    onAction?.('Sign');
    if (!address) {
      setSimulated((list) => [{ id: list.length + 1, message }, ...list]);
      setText('');
      return;
    }
    if (await send({ network, pkgPath, appName: title }, 'Sign', [message], setTx)) {
      setText('');
      setPage(1);
      await load();
    }
  }

  async function remove(id: number) {
    onAction?.('Remove');
    if (await send({ network, pkgPath, appName: title }, 'Remove', [String(id)], setTx)) await load();
  }

  async function connectWallet() {
    setProblem('');
    try {
      await connect(network, title);
    } catch (error) {
      setProblem(errorMessage(error));
    }
  }

  return (
    <section className="app" style={{ '--accent': accent } as CSSProperties} aria-label={title}>
      <header className="app-head">
        <h2>{title}</h2>
        <p className="app-status" data-source={feed.source}>
          {feed.source === 'loading' && 'Reading the chain'}
          {feed.source === 'live' && `Live on ${networkName}, block ${feed.height}`}
          {feed.source === 'cached' && `Cached at block ${feed.height}`}
          {feed.source === 'down' && 'Network unavailable'}
        </p>
      </header>

      <form className="app-form" onSubmit={submit} noValidate>
        <label htmlFor="app-message">Your message</label>
        <textarea
          id="app-message"
          rows={2}
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              event.currentTarget.form?.requestSubmit();
            }
          }}
          placeholder="Say hello"
          aria-invalid={problem !== '' || length > MAX_MESSAGE}
          aria-describedby="app-hint"
        />
        <div className="app-row">
          <p id="app-hint" className="app-hint" data-over={length > MAX_MESSAGE}>
            {length}/{MAX_MESSAGE}
            {address ? `. Signing as ${short(address)}` : '. No wallet needed'}
          </p>
          <button className="app-button" disabled={busy}>
            {busy ? 'Signing' : address ? 'Sign on-chain' : 'Sign'}
          </button>
        </div>
        {address && real && <p className="app-warning">This is mainnet. Signing spends real GNOT.</p>}
        {problem && (
          <p className="app-problem" role="alert">
            {problem}
          </p>
        )}
      </form>
      <TxNote status={tx} network={network} />

      <ul className="app-list">
        {simulated.map((entry) => (
          <li key={`simulated-${entry.id}`} data-simulated>
            <p dir="auto">{entry.message}</p>
            <small>You. Simulation, not saved on-chain</small>
          </li>
        ))}
        {feed.data.entries.map((entry) => (
          <li key={entry.id}>
            <p dir="auto">{entry.message}</p>
            <small>
              {short(entry.author)}, block {entry.height}
            </small>
            {entry.author === address && (
              <button className="app-link" disabled={busy} onClick={() => remove(entry.id)}>
                Remove
              </button>
            )}
          </li>
        ))}
        {feed.source === 'loading' && <li className="app-empty">Loading messages</li>}
        {feed.source === 'live' && feed.data.total === 0 && simulated.length === 0 && (
          <li className="app-empty">No messages yet. Be the first to sign.</li>
        )}
        {feed.source === 'down' && (
          <li className="app-empty">
            The network did not answer. You can still try the app.{' '}
            <button className="app-link" onClick={() => void load()}>
              Try again
            </button>
          </li>
        )}
      </ul>

      <footer className="app-foot">
        {feed.source === 'live' && feed.data.pages > 1 && (
          <span className="app-pages">
            <button className="app-link" disabled={page <= 1} onClick={() => setPage(page - 1)}>
              Newer
            </button>
            <button className="app-link" disabled={page >= feed.data.pages} onClick={() => setPage(page + 1)}>
              Older
            </button>
          </span>
        )}
        {!address && (
          <button className="app-link" onClick={connectWallet}>
            Connect Adena to sign for real
          </button>
        )}
      </footer>
    </section>
  );
}
