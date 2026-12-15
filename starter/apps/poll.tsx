import { useCallback, useEffect, useState, type CSSProperties, type FormEvent } from 'react';
import { latestHeight, NETWORKS, readJSON } from './chain.js';
import { TxNote } from './TxNote';
import type { AppProps } from './types';
import { connect, errorMessage, send, useWallet, type TxStatus } from './wallet';

type Poll = {
  id: number;
  author: string;
  question: string;
  options: string[];
  counts: number[];
  created: number;
  closes: number;
  closed: boolean;
  /** Only on polls made in simulation. */
  simulated?: boolean;
};
type Page = { total: number; page: number; pages: number; height: number; polls: Poll[] };
type Feed = { source: 'loading' | 'live' | 'cached' | 'down'; height: number; data: Page };

const MAX_QUESTION = 140;
const MAX_OPTION = 60;
const DURATIONS = [
  { blocks: 100, label: '100 blocks' },
  { blocks: 1000, label: '1,000 blocks' },
  { blocks: 10000, label: '10,000 blocks' },
];
const EMPTY: Page = { total: 0, page: 1, pages: 1, height: 0, polls: [] };
const short = (address: string) => `${address.slice(0, 8)}...${address.slice(-4)}`;
const chars = (text: string) => [...text.trim()].length;

export default function PollApp({ config, snapshot, onAction }: AppProps<Page>) {
  const { network, pkgPath, title, accent } = config;
  const { rpc, name: networkName, real } = NETWORKS[network];
  const address = useWallet();
  const [feed, setFeed] = useState<Feed>({ source: 'loading', height: 0, data: EMPTY });
  const [page, setPage] = useState(1);
  const [votes, setVotes] = useState<Record<number, number>>({});
  const [simulatedPolls, setSimulatedPolls] = useState<Poll[]>([]);
  const [simulatedVotes, setSimulatedVotes] = useState<Record<string, number>>({});
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState(['', '']);
  const [blocks, setBlocks] = useState(DURATIONS[0].blocks);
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

  // Which option the connected address chose, read from the contract.
  useEffect(() => {
    if (!address || feed.source !== 'live') return setVotes({});
    let current = true;
    Promise.all(
      feed.data.polls.map(async ({ id }) => [id, (await readJSON(rpc, pkgPath, `vote/${id}/${address}`)).option] as const),
    ).then((list) => current && setVotes(Object.fromEntries(list)), () => {});
    return () => {
      current = false;
    };
  }, [address, feed, rpc, pkgPath]);

  const busy = tx.state === 'preparing' || tx.state === 'waiting' || tx.state === 'sent';

  async function create(event: FormEvent) {
    event.preventDefault();
    const text = question.trim().replace(/\s+/g, ' ');
    const choices = options.map((option) => option.trim().replace(/\s+/g, ' ')).filter(Boolean);
    if (!text) return setProblem('Write a question first.');
    if (chars(text) > MAX_QUESTION) return setProblem(`Shorten the question to ${MAX_QUESTION} characters.`);
    if (choices.length < 2) return setProblem('Add at least two options.');
    if (choices.some((choice) => chars(choice) > MAX_OPTION)) return setProblem(`Keep each option under ${MAX_OPTION} characters.`);
    if (choices.some((choice) => choice.includes('|'))) return setProblem('Options cannot contain the "|" character.');
    if (new Set(choices.map((choice) => choice.toLowerCase())).size !== choices.length) return setProblem('Each option must be different.');
    setProblem('');
    onAction?.('Create');
    if (!address) {
      const height = feed.height;
      setSimulatedPolls((list) => [
        { id: -(list.length + 1), author: '', question: text, options: choices, counts: choices.map(() => 0), created: height, closes: height + blocks, closed: false, simulated: true },
        ...list,
      ]);
      setQuestion('');
      setOptions(['', '']);
      return;
    }
    if (await send({ network, pkgPath, appName: title }, 'Create', [text, choices.join('|'), String(blocks)], setTx)) {
      setQuestion('');
      setOptions(['', '']);
      setPage(1);
      await load();
    }
  }

  async function vote(poll: Poll, option: number) {
    onAction?.('Vote');
    if (!address || poll.simulated) {
      setSimulatedVotes((old) => ({ ...old, [poll.id]: option }));
      return;
    }
    if (await send({ network, pkgPath, appName: title }, 'Vote', [String(poll.id), String(option)], setTx)) await load();
  }

  async function connectWallet() {
    setProblem('');
    try {
      await connect(network, title);
    } catch (error) {
      setProblem(errorMessage(error));
    }
  }

  const polls = [...simulatedPolls, ...feed.data.polls];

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

      <form className="app-form" onSubmit={create} noValidate>
        <label htmlFor="poll-question">Ask a question</label>
        <input id="poll-question" value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Rye or spelt?" maxLength={MAX_QUESTION * 2} />
        <fieldset className="app-options">
          <legend>Options</legend>
          {options.map((option, index) => (
            <div key={index} className="app-option-input">
              <input
                aria-label={`Option ${index + 1}`}
                value={option}
                onChange={(event) => setOptions(options.map((old, i) => (i === index ? event.target.value : old)))}
                placeholder={`Option ${index + 1}`}
                maxLength={MAX_OPTION * 2}
              />
              {options.length > 2 && (
                <button type="button" className="app-link" onClick={() => setOptions(options.filter((_, i) => i !== index))}>
                  Remove
                </button>
              )}
            </div>
          ))}
          {options.length < 5 && (
            <button type="button" className="app-link" onClick={() => setOptions([...options, ''])}>
              Add an option
            </button>
          )}
        </fieldset>
        <div className="app-row">
          <label className="app-inline">
            Open for
            <select value={blocks} onChange={(event) => setBlocks(Number(event.target.value))}>
              {DURATIONS.map(({ blocks, label }) => (
                <option key={blocks} value={blocks}>{label}</option>
              ))}
            </select>
          </label>
          <button className="app-button" disabled={busy}>
            {busy ? 'Sending' : address ? 'Create on-chain' : 'Create'}
          </button>
        </div>
        <p className="app-hint">{address ? `Creating as ${short(address)}` : 'No wallet needed to try it'}</p>
        {address && real && <p className="app-warning">This is mainnet. Every transaction spends real GNOT.</p>}
        {problem && (
          <p className="app-problem" role="alert">
            {problem}
          </p>
        )}
      </form>
      <TxNote status={tx} network={network} />

      <ul className="app-list">
        {polls.map((poll) => {
          const mine = poll.simulated || !address ? simulatedVotes[poll.id] : votes[poll.id] >= 0 ? votes[poll.id] : undefined;
          const simulatedVote = (poll.simulated || !address) && simulatedVotes[poll.id] !== undefined;
          const counts = poll.counts.map((count, index) => count + (simulatedVote && simulatedVotes[poll.id] === index ? 1 : 0));
          const total = counts.reduce((sum, count) => sum + count, 0);
          const open = !poll.closed && (feed.height === 0 || feed.height < poll.closes);
          const canVote = open && mine === undefined && !busy;
          return (
            <li key={poll.id} data-simulated={poll.simulated || undefined}>
              <p dir="auto" className="app-question">{poll.question}</p>
              <ul className="app-choices">
                {poll.options.map((option, index) => {
                  const share = total ? Math.round((counts[index] / total) * 100) : 0;
                  return (
                    <li key={index}>
                      <button
                        className="app-choice"
                        disabled={!canVote}
                        aria-pressed={mine === index}
                        onClick={() => vote(poll, index)}
                        style={{ '--share': `${share}%` } as CSSProperties}
                      >
                        <span dir="auto">{option}</span>
                        <span className="app-count">
                          {counts[index]} {counts[index] === 1 ? 'vote' : 'votes'}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              <small>
                {poll.simulated
                  ? 'Your poll. Simulation, not saved on-chain'
                  : `${short(poll.author)}, ${open ? `open until block ${poll.closes}` : `closed at block ${poll.closes}`}`}
                {simulatedVote && !poll.simulated && '. Your vote is a simulation, not saved on-chain'}
                {mine !== undefined && !simulatedVote && '. You voted'}
              </small>
            </li>
          );
        })}
        {feed.source === 'loading' && <li className="app-empty">Loading polls</li>}
        {feed.source === 'live' && feed.data.total === 0 && simulatedPolls.length === 0 && (
          <li className="app-empty">No polls yet. Ask the first question.</li>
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
            Connect Adena to vote for real
          </button>
        )}
      </footer>
    </section>
  );
}
