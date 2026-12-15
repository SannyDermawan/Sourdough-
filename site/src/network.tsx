import { createContext, useContext, useState, type ReactNode } from 'react';
import { networks } from './config';

const Context = createContext({ network: networks[0], choose: (_id: string) => {} });

export function NetworkProvider({ children }: { children: ReactNode }) {
  const [id, choose] = useState(networks[0].id);
  return <Context value={{ network: networks.find((item) => item.id === id)!, choose }}>{children}</Context>;
}

export const useNetwork = () => useContext(Context);
