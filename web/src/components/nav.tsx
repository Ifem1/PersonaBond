"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useWallet } from "@/lib/wallet";
import { shortAddress } from "@/lib/types";
import { isLiveMode, CONTRACT_ADDRESS } from "@/lib/genlayer";

const LINKS = [
  { href: "/explore", label: "Explore" },
  { href: "/verdicts", label: "Verdicts" },
  { href: "/create", label: "Create" },
  { href: "/dashboard", label: "My Personas" },
  { href: "/about", label: "About" },
];

export function Nav() {
  const path = usePathname();
  const { address, connecting, connect, disconnect } = useWallet();

  return (
    <header className="sticky top-0 z-50 border-b border-smoke/60 bg-obsidian/80 backdrop-blur-xl">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2.5 shrink-0">
          <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet to-cyan flex items-center justify-center font-display font-bold text-obsidian text-sm">
            PB
          </span>
          <span className="font-display font-semibold tracking-tight hidden sm:block">
            PersonaBond
          </span>
        </Link>

        {isLiveMode && (
          <span
            title={`Contract ${CONTRACT_ADDRESS}`}
            className="mono text-[10px] uppercase tracking-wider px-2 py-1 rounded-full border border-exception/40 text-exception bg-exception/10 shrink-0 hidden md:inline-flex items-center gap-1.5"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-exception animate-pulse" />
            Live · {shortAddress(CONTRACT_ADDRESS ?? "")}
          </span>
        )}

        <nav className="flex items-center gap-1 text-sm overflow-x-auto">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition ${
                path.startsWith(l.href)
                  ? "text-soft bg-graphite"
                  : "text-slate hover:text-soft"
              }`}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        {address ? (
          <div className="flex items-center gap-2 shrink-0">
            <span className="mono text-xs px-3 py-2 rounded-lg border border-smoke text-cyan">
              {shortAddress(address)}
            </span>
            <button
              onClick={disconnect}
              title="Disconnect wallet"
              className="text-xs px-3 py-2 rounded-lg border border-smoke text-slate hover:border-breach/50 hover:text-breach transition"
            >
              Disconnect
            </button>
          </div>
        ) : (
          <button
            onClick={connect}
            disabled={connecting}
            className="text-sm px-4 py-2 rounded-lg bg-violet hover:bg-violet/85 transition font-medium shrink-0 disabled:opacity-50"
          >
            {connecting ? "Connecting…" : "Connect Wallet"}
          </button>
        )}
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-smoke/60 mt-24">
      <div className="max-w-6xl mx-auto px-6 py-10 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate">
        <div>
          <span className="font-display text-soft">PersonaBond</span> — Stake
          your persona. Prove your consistency.
        </div>
        <div className="mono text-xs">
          Judgement layer powered by GenLayer consensus
        </div>
      </div>
    </footer>
  );
}
