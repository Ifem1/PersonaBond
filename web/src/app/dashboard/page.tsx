"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { listPersonas, listChallenges } from "@/lib/protocol";
import { Persona, Challenge, shortAddress } from "@/lib/types";
import { useWallet } from "@/lib/wallet";
import { PersonaCard } from "@/components/persona-card";
import {
  EmptyState,
  PrimaryButton,
  SectionTitle,
  VerdictRibbon,
  StatusBadge,
} from "@/components/ui";

export default function DashboardPage() {
  const { address, connect, connecting } = useWallet();
  const [personas, setPersonas] = useState<Persona[]>([]);
  const [challenges, setChallenges] = useState<Challenge[]>([]);

  useEffect(() => {
    let cancelled = false;
    const refresh = async () => {
      const [p, c] = await Promise.all([listPersonas(), listChallenges()]);
      if (cancelled) return;
      setPersonas(p);
      setChallenges(c);
    };
    refresh();
    window.addEventListener("personabond-update", refresh);
    return () => {
      cancelled = true;
      window.removeEventListener("personabond-update", refresh);
    };
  }, []);

  const personaById = new Map(personas.map((p) => [p.personaId, p]));

  if (!address) {
    return (
      <div className="max-w-2xl mx-auto px-6 py-32 text-center">
        <h1 className="text-3xl font-bold tracking-tight mb-3">My Personas</h1>
        <p className="text-slate mb-8">
          Connect your wallet to view the personas you own, open challenges
          that need a response, and your trust score movement.
        </p>
        <PrimaryButton onClick={connect} disabled={connecting}>
          {connecting ? "Connecting…" : "Connect Wallet"}
        </PrimaryButton>
      </div>
    );
  }

  const mine = personas.filter(
    (p) => p.owner.toLowerCase() === address.toLowerCase()
  );
  const myPersonaIds = new Set(mine.map((p) => p.personaId));

  const needsResponse = challenges.filter(
    (c) =>
      myPersonaIds.has(c.personaId) &&
      c.status === "submitted"
  );
  const openOnMine = challenges.filter(
    (c) =>
      myPersonaIds.has(c.personaId) &&
      (c.status === "submitted" || c.status === "awaiting_review")
  );
  const recentVerdictsOnMine = challenges
    .filter((c) => myPersonaIds.has(c.personaId) && c.status === "resolved")
    .slice(0, 5);
  const myChallengesFiled = challenges.filter(
    (c) => c.challenger.toLowerCase() === address.toLowerCase()
  );

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
        <div>
          <h1 className="text-3xl font-bold tracking-tight mb-1">My Personas</h1>
          <p className="mono text-xs text-slate">{shortAddress(address)}</p>
        </div>
        <PrimaryButton href="/create">+ New Persona</PrimaryButton>
      </div>

      {/* Priority: responses needed */}
      {needsResponse.length > 0 && (
        <div className="panel border-gold/40 p-5 mb-10">
          <div className="text-gold font-medium mb-3">
            {needsResponse.length} challenge{needsResponse.length > 1 && "s"} awaiting your response
          </div>
          <div className="space-y-2">
            {needsResponse.map((c) => (
              <Link
                key={c.challengeId}
                href={`/challenge/${c.challengeId}/respond`}
                className="block bg-ink border border-smoke rounded-xl p-4 hover:border-gold/50 transition"
              >
                <div className="flex items-center justify-between gap-3 mb-1">
                  <span className="text-sm font-medium">
                    {personaById.get(c.personaId)?.name}
                  </span>
                  <StatusBadge status={c.status} />
                </div>
                <p className="text-sm text-slate line-clamp-1">{c.disputedAction}</p>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-12">
        {[
          ["Active personas", mine.filter((p) => p.status === "active").length],
          ["Open challenges", openOnMine.length],
          ["Response needed", needsResponse.length],
          ["Challenges filed by me", myChallengesFiled.length],
        ].map(([label, n]) => (
          <div key={label as string} className="panel p-5">
            <div className="font-display text-3xl font-bold">{n}</div>
            <div className="text-xs text-slate mt-1">{label}</div>
          </div>
        ))}
      </div>

      {/* My personas */}
      <SectionTitle>Personas I Own</SectionTitle>
      {mine.length === 0 ? (
        <EmptyState
          title="No personas yet"
          body="You haven't bonded a persona with this wallet. Create a public charter and make consistency visible."
        />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-12">
          {mine.map((p) => (
            <PersonaCard key={p.personaId} persona={p} />
          ))}
        </div>
      )}

      {/* Recent verdicts */}
      {recentVerdictsOnMine.length > 0 && (
        <>
          <div className="mt-12">
            <SectionTitle>Recent Verdicts on My Personas</SectionTitle>
          </div>
          <div className="space-y-2">
            {recentVerdictsOnMine.map((c) => (
              <Link
                key={c.challengeId}
                href={`/challenge/${c.challengeId}`}
                className="panel p-4 flex items-center justify-between gap-4 hover:border-violet/50 transition"
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium">
                    {personaById.get(c.personaId)?.name}
                  </div>
                  <p className="text-sm text-slate line-clamp-1">{c.shortReason}</p>
                </div>
                {c.finalVerdict && <VerdictRibbon verdict={c.finalVerdict} />}
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
