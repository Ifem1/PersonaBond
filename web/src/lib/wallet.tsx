"use client";

// Wallet abstraction. In live mode (NEXT_PUBLIC_GENLAYER_CONTRACT set),
// this connects your actual injected wallet (MetaMask, Brave Wallet, Rabby,
// etc.) via window.ethereum, and every contract write is signed by that
// wallet — genlayer-js routes eth_sendTransaction/personal_sign through the
// injected provider when the client's account is a plain address (see
// genlayer.ts). Outside live mode, it falls back to a persistent local demo
// address so the UI flow still works without an extension or a deployed
// contract.
//
// Connection persists across refresh but not across browser/tab restarts:
// the address lives in sessionStorage, so closing the tab or the browser
// clears it, while a page refresh keeps the wallet connected until the user
// explicitly disconnects.

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";
import {
  isLiveMode,
  connectInjectedWallet,
  clearConnectedAddress,
} from "./genlayer";

type WalletState = {
  address: string | null;
  connecting: boolean;
  connect: () => Promise<void>;
  disconnect: () => void;
};

const WalletContext = createContext<WalletState>({
  address: null,
  connecting: false,
  connect: async () => {},
  disconnect: () => {},
});

const SESSION_KEY = "personabond-wallet-session";
const DEMO_ADDR_KEY = "personabond-wallet-demo-addr";

function randomAddress(): string {
  const hex = "0123456789abcdef";
  let out = "0x";
  for (let i = 0; i < 40; i++) out += hex[Math.floor(Math.random() * 16)];
  return out;
}

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const [address, setAddress] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);

  useEffect(() => {
    // Only restore a connection made earlier in this same browser session.
    const saved = window.sessionStorage.getItem(SESSION_KEY);
    if (!saved) return;

    (async () => {
      if (isLiveMode) {
        // Re-request accounts so genlayer.ts's signer address is populated
        // again after a refresh (it isn't itself persisted).
        try {
          const addr = await connectInjectedWallet();
          setAddress(addr);
        } catch {
          window.sessionStorage.removeItem(SESSION_KEY);
        }
      } else {
        setAddress(saved);
      }
    })();
  }, []);

  const connect = useCallback(async () => {
    setConnecting(true);
    try {
      const eth = (window as unknown as { ethereum?: { request: (a: { method: string }) => Promise<string[]> } }).ethereum;
      let addr: string;
      if (isLiveMode) {
        // Prompts the injected wallet directly — this is the address that
        // will sign every contract write and show up as persona.owner /
        // challenge.challenger on-chain.
        addr = await connectInjectedWallet();
      } else if (eth) {
        const accounts = await eth.request({ method: "eth_requestAccounts" });
        addr = accounts[0];
      } else {
        // Reuse the same demo address across sessions so a persona you
        // created earlier is still recognised as "yours" later.
        addr = window.localStorage.getItem(DEMO_ADDR_KEY) ?? randomAddress();
        window.localStorage.setItem(DEMO_ADDR_KEY, addr);
      }
      window.sessionStorage.setItem(SESSION_KEY, addr);
      setAddress(addr);
    } finally {
      setConnecting(false);
    }
  }, []);

  const disconnect = useCallback(() => {
    window.sessionStorage.removeItem(SESSION_KEY);
    clearConnectedAddress();
    setAddress(null);
  }, []);

  return (
    <WalletContext.Provider value={{ address, connecting, connect, disconnect }}>
      {children}
    </WalletContext.Provider>
  );
}

export function useWallet() {
  return useContext(WalletContext);
}
