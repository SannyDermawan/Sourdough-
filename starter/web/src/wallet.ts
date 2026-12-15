// Adena wallet: connecting, switching network and sending contract calls.
// https://docs.adena.app/integrations
import { useSyncExternalStore } from 'react';
import { latestHeight, NETWORKS } from './chain.js';

type Reply<T = Record<string, unknown>> = { code: number; status: string; type: string; message: string; data: T };

type Adena = {
  AddEstablish(name: string): Promise<Reply>;
  GetAccount(): Promise<Reply<{ address: string; chainId: string }>>;
  SwitchNetwork(chainId: string): Promise<Reply>;
  AddNetwork(network: { chainId: string; rpcUrl: string; chainName: string }): Promise<Reply>;
  DoContract(request: unknown, options?: unknown): Promise<Reply<{ hash?: string; height?: string; log?: string }>>;
};

declare global {
  interface Window {
    adena?: Adena;
  }
}

export type TxStatus =
  | { state: 'idle' }
  | { state: 'preparing' }
  | { state: 'waiting' }
  | { state: 'sent'; hash: string }
  | { state: 'confirmed'; hash: string; height: string }
  | { state: 'rejected'; message: string }
  | { state: 'failed'; message: string };

class WalletError extends Error {
  constructor(
    message: string,
    readonly rejected = false,
  ) {
    super(message);
  }
}

let address: string | undefined;
const listeners = new Set<() => void>();

function setAddress(next: string | undefined) {
  address = next;
  listeners.forEach((listener) => listener());
}

/** The connected address, or undefined. */
export function useWallet() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => address,
    () => undefined,
  );
}

const ADVICE: Record<string, string> = {
  WALLET_LOCKED: 'Adena is locked. Unlock it and try again.',
  NO_ACCOUNT: 'Adena has no account yet. Create one in the extension first.',
  UNRESOLVED_TRANSACTION_EXISTS: 'Adena has another request open. Finish that one first.',
  NETWORK_TIMEOUT: 'The network did not answer in time. Check your wallet history before you retry.',
};

/** Adena reuses numeric codes for unrelated results, so the type decides. */
function check<T>(reply: Reply<T>, accepted: string[] = []): T {
  if (reply.status === 'success' || accepted.includes(reply.type)) return reply.data;
  if (reply.type.endsWith('_REJECTED')) throw new WalletError('You declined the request in Adena. Nothing was sent.', true);
  const log = (reply.data as { log?: string } | undefined)?.log;
  const reason = log?.match(/panic: ([^\n]+)/)?.[1] ?? log?.split('\n')[0];
  throw new WalletError(ADVICE[reply.type] ?? reason ?? reply.message);
}

export async function connect(chainId: string, appName: string): Promise<string> {
  const { adena } = window;
  if (!adena) throw new WalletError('Adena is not installed. Real signing needs the Adena extension in a desktop browser.');
  check(await adena.AddEstablish(appName), ['ALREADY_CONNECTED']);
  let account = check(await adena.GetAccount());
  if (account.chainId !== chainId) {
    let reply = await adena.SwitchNetwork(chainId);
    if (reply.type === 'UNADDED_NETWORK') {
      const { rpc, name } = NETWORKS[chainId];
      check(await adena.AddNetwork({ chainId, rpcUrl: rpc, chainName: name }), ['NETWORK_ALREADY_EXISTS']);
      reply = await adena.SwitchNetwork(chainId);
    }
    check(reply, ['REDUNDANT_CHANGE_REQUEST']);
    account = check(await adena.GetAccount());
  }
  setAddress(account.address);
  return account.address;
}

export const disconnect = () => setAddress(undefined);

export function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Something unexpected happened.';
}

/** Calls a contract function and reports every step. Resolves to true once confirmed. */
export async function send(
  target: { network: string; pkgPath: string; appName: string },
  functionName: string,
  args: string[],
  onStatus: (status: TxStatus) => void,
): Promise<boolean> {
  try {
    onStatus({ state: 'preparing' });
    const caller = await connect(target.network, target.appName);
    onStatus({ state: 'waiting' });
    const message = { type: '/vm.m_call', value: { caller, send: '', pkg_path: target.pkgPath, func: functionName, args } };
    const result = check(await window.adena!.DoContract({ messages: [message] }, { isVisibleResult: false }));
    const hash = result.hash ?? '';
    onStatus({ state: 'sent', hash });
    // The node we read from can lag behind the one Adena used.
    const { rpc } = NETWORKS[target.network];
    for (let attempt = 0; attempt < 15; attempt++) {
      const height = await latestHeight(rpc).catch(() => 0);
      if (result.height && height >= Number(result.height)) {
        onStatus({ state: 'confirmed', hash, height: result.height });
        return true;
      }
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
    onStatus({ state: 'failed', message: 'The transaction was sent, but the network has not confirmed it yet. Check the explorer before you retry.' });
  } catch (error) {
    const rejected = error instanceof WalletError && error.rejected;
    onStatus({ state: rejected ? 'rejected' : 'failed', message: errorMessage(error) });
  }
  return false;
}
