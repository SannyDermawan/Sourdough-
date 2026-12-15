import { NETWORKS } from './chain.js';
import type { TxStatus } from './wallet';

const TEXT = {
  preparing: 'Preparing your transaction',
  waiting: 'Waiting for your approval in Adena',
  sent: 'Sent. Waiting for confirmation',
  confirmed: 'Confirmed on-chain',
  rejected: 'Declined',
  failed: 'Not completed',
};

export const explorerUrl = (network: string, hash: string) =>
  network === 'dev' ? undefined : `https://gnoscan.io/transactions/details?txhash=${encodeURIComponent(hash)}&chainId=${network}`;

/** Shows where a transaction is, including its hash once there is one. */
export function TxNote({ status, network }: { status: TxStatus; network: string }) {
  if (status.state === 'idle') return null;
  const hash = 'hash' in status ? status.hash : '';
  const url = hash && explorerUrl(network, hash);
  return (
    <div className="app-note" data-state={status.state} role="status">
      <strong>{TEXT[status.state]}</strong>
      {'message' in status && <span>{status.message}</span>}
      {status.state === 'confirmed' && (
        <span>
          Block {status.height} on {NETWORKS[network].name}
        </span>
      )}
      {hash && (url ? <a href={url} target="_blank" rel="noreferrer">Transaction {hash.slice(0, 10)}...</a> : <span>Transaction {hash.slice(0, 10)}...</span>)}
    </div>
  );
}
