import { useCallback, useEffect, useState, type CSSProperties, type FormEvent } from 'react';
import { latestHeight, NETWORKS, readJSON } from './chain.js';
import { TxNote } from './TxNote';
import type { AppProps } from './types';
import { connect, errorMessage, send, useWallet, type TxStatus } from './wallet';

type Member = { address: string; name: string; joined: number };
type Page = { total: number; page: number; pages: number; members: Member[] };
type Feed = { source: 'loading' | 'live' | 'cached' | 'down'; height: number; data: Page };

const EMPTY: Page = { total: 0, page: 1, pages: 1, members: [] };
const NAME = /^[a-z][a-z0-9_-]{2,23}$/;
const short = (address: string) => `${address.slice(0, 8)}...${address.slice(-4)}`;

export default function Members({ config, snapshot, onAction }: AppProps<Page>) {
  const { network, pkgPath, title, accent } = config;
  const { rpc, name: networkName, real } = NETWORKS[network];
  const address = useWallet();
  const [feed, setFeed] = useState<Feed>({ source: 'loading', height: 0, data: EMPTY });
  const [page, setPage] = useState(1);
  const [me, setMe] = useState<Member | null>(null);
  const [simulated, setSimulated] = useState<string | null>(null);
  const [name, setName] = useState('');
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

  useEffect(() => {
    if (!address) return setMe(null);
    let current = true;
    readJSON(rpc, pkgPath, `who/${address}`).then((member) => current && setMe(member), () => {});
    return () => {
      current = false;
    };
  }, [address, rpc, pkgPath, feed]);

  const busy = tx.state === 'preparing' || tx.state === 'waiting' || tx.state === 'sent';
  const current = address ? me?.name : simulated;

  async function submit(event: FormEvent) {
    event.preventDefault();
    const wanted = name.trim();
    if (!NAME.test(wanted)) {
      return setProblem('Use 3 to 24 lowercase letters, digits, dashes or underscores, starting with a letter.');
    }
    if (wanted === current) return setProblem('That is already your name.');
    if (feed.data.members.some((member) => member.name === wanted && member.address !== address)) return setProblem('That name is taken.');
    setProblem('');
    const action = current ? 'Rename' : 'Join';
    onAction?.(action);
    if (!address) {
      setSimulated(wanted);
      setName('');
      return;
    }
    if (await send({ network, pkgPath, appName: title }, action, [wanted], setTx)) {
      setName('');
      await load();
    }
  }

  async function leave() {
    onAction?.('Leave');
    if (!address) return setSimulated(null);
    if (await send({ network, pkgPath, appName: title }, 'Leave', [], setTx)) await load();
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
        <label htmlFor="member-name">{current ? `You are ${current}. Choose a new name` : 'Choose a name'}</label>
        <input
          id="member-name"
          value={name}
          onChange={(event) => setName(event.target.value.toLowerCase())}
          placeholder="baker"
          autoComplete="off"
          spellCheck={false}
          maxLength={24}
          aria-invalid={problem !== ''}
          aria-describedby="member-hint"
        />
        <div className="app-row">
          <p id="member-hint" className="app-hint">
            {address ? `Signing as ${short(address)}` : 'No wallet needed to try it'}
          </p>
          <span className="app-actions">
            {current && (
              <button type="button" className="app-link" disabled={busy} onClick={leave}>
                Leave
              </button>
            )}
            <button className="app-button" disabled={busy}>
              {busy ? 'Sending' : current ? 'Rename' : address ? 'Join on-chain' : 'Join'}
            </button>
          </span>
        </div>
        {address && real && <p className="app-warning">This is mainnet. Every transaction spends real GNOT.</p>}
        {problem && (
          <p className="app-problem" role="alert">
            {problem}
          </p>
        )}
      </form>
      <TxNote status={tx} network={network} />

      <p className="app-total">
        {feed.source === 'loading' ? 'Loading members' : `${feed.data.total} ${feed.data.total === 1 ? 'member' : 'members'}`}
      </p>
      <ul className="app-list">
        {!address && simulated && (
          <li data-simulated>
            <p>{simulated}</p>
            <small>You. Simulation, not saved on-chain</small>
          </li>
        )}
        {feed.data.members.map((member) => (
          <li key={member.address} data-mine={member.address === address || undefined}>
            <p>{member.name}</p>
            <small>
              {short(member.address)}, joined at block {member.joined}
              {member.address === address && '. This is you'}
            </small>
          </li>
        ))}
        {feed.source === 'live' && feed.data.total === 0 && !simulated && <li className="app-empty">Nobody has joined yet. Be the first.</li>}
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
              Previous
            </button>
            <button className="app-link" disabled={page >= feed.data.pages} onClick={() => setPage(page + 1)}>
              Next
            </button>
          </span>
        )}
        {!address && (
          <button className="app-link" onClick={connectWallet}>
            Connect Adena to join for real
          </button>
        )}
      </footer>
    </section>
  );
}
