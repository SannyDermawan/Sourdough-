export type AppConfig = {
  title: string;
  accent: string;
  /** Chain ID, see NETWORKS in chain.js. */
  network: string;
  pkgPath: string;
};

export type AppProps<Snapshot = unknown> = {
  config: AppConfig;
  /** Shown, with a label, when the network cannot be reached. */
  snapshot?: { height: number; data: Snapshot };
  /** Called with the contract function when the visitor uses it. */
  onAction?: (functionName: string) => void;
};
