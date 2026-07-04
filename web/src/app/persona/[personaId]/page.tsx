"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  getPersona,
  getPersonaClauses,
  getPersonaChallenges,
} from "@/lib/protocol";
import {
  Persona,
  Clause,
  Challenge,
  PERSONA_TYPE_LABELS,
  shortAddress,
} from "@/lib/types";
import {
  TrustMeter,
  StatusBadge,
  VerdictRibbon,
  EmptyState,
  PrimaryButton,
  SectionTitle,
} from "@/components/ui";

export default function PersonaProfilePage() {
  const { personaId } = useParams<{ personaId: string }>();
  const [persona, setPersona] = useState<Persona | null | undefined>(undefined);
  const [clauses, setClauses] = useState<Clause[]>([]);
  const [challenges, setChallenges] = useState<Challenge[]>([]);

  useEffect(() => {
    let cancelled = false;
    const refresh = async () => {
      const [p, c, ch] = await Promise.all([
        getPersona(personaId),
        getPersonaClauses(personaId),
        getPersonaChallenges(personaId),
      ]);
      if (cancelled) return;
      setPersona(p ?? null);
      setClauses(c);
      setChallenges(ch);
    };
    refresh();
    window.addEventListener("personabond-update", refresh);
    return () => {
      cancelled = true;
      window.removeEventListener("personabond-update", refresh);
    };
  }, [personaId]);

  if (persona === undefined) {
    return <div className="max-w-6xl mx-auto px-6 py-20"><div className="panel h-64 animate-pulse" /></div>;
  }
  if (persona === null) {
    return (
      <div className="max-w-2xl mx-auto px-6 py-24">
        <EmptyState title="Persona not found" body="This persona id does not exist in the registry." />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
      {/* Banner */}
      <div className="panel panel-glow p-6 sm:p-8 mb-8 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-violet/10 via-transparent to-cyan/5 pointer-events-none" />
        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div>
            <div className="mono text-[11px] uppercase tracking-widest text-slate mb-2">
              {PERSONA_TYPE_LABELS[persona.type]} · {persona.personaId}
            </div>
            <h1 className="text-3xl font-bold tracking-tight mb-2">
              {persona.name}
            </h1>
            <div className="flex items-center gap-3 flex-wrap">
              <StatusBadge status={persona.status} />
              <span className="mono text-xs text-slate">
                owner {shortAddress(persona.owner)}
              </span>
              <span className="mono text-xs text-slate">
                charter {persona.charterHash}
              </span>
            </div>
          </div>
          <PrimaryButton href={`/persona/${persona.personaId}/challenge`}>
            Challenge Consistency
          </PrimaryButton>
        </div>
      </div>

      <div className="grid lg:grid-cols-[260px_1fr_340px] gap-6">
        {/* Left: identity + trust */}
        <div className="space-y-6">
          <div className="panel p-6 flex flex-col items-center">
            <TrustMeter
              score={persona.trustScore}
              breaches={persona.confirmedBreaches}
              size={140}
            />
          </div>
          <div className="panel p-5 space-y-3 text-sm">
            {[
              ["Challenges", persona.totalChallenges],
              ["Confirmed breaches", persona.confirmedBreaches],
              ["Minor drifts", persona.minorDrifts],
              ["Severe breaches", persona.severeBreaches],
            ].map(([k, v]) => (
              <div key={k as string} className="flex justify-between">
                <span className="text-slate">{k}</span>
                <span className="mono">{v}</span>
              </div>
            ))}
            <div className="flex justify-between pt-2 border-t border-smoke/60">
              <span className="text-slate">Bonded since</span>
              <span className="mono text-xs">
                {new Date(persona.createdAt).toLocaleDateString()}
              </span>
            </div>
          </div>
          {(persona.values ?? []).length > 0 && (
            <div className="panel p-5">
              <div className="text-xs uppercase tracking-widest text-slate mono mb-3">
                Declared Values
              </div>
              <div className="flex flex-wrap gap-1.5">
                {persona.values.map((v) => (
                  <span key={v} className="px-2 py-0.5 rounded-md bg-violet/10 border border-violet/20 text-violet text-xs">
                    {v}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Centre: charter */}
        <div>
          <SectionTitle sub="The public commitments this persona is bonded to.">
            Active Charter
          </SectionTitle>
          <p className="text-sm text-slate leading-relaxed mb-6">
            {persona.summary}
          </p>
          <div className="space-y-3">
            {clauses.map((c) => (
              <div key={c.clauseId} className="panel p-5">
                <div className="flex items-center justify-between mb-2">
                  <span className="mono text-xs text-cyan">{c.clauseId}</span>
                  <span className="mono text-[10px] uppercase tracking-wider text-slate border border-smoke rounded-full px-2 py-0.5">
                    {c.strictness}
                  </span>
                </div>
                <p className="text-sm leading-relaxed">{c.text}</p>
                <div className="mono text-xs text-slate mt-3">
                  {c.category.replace(/_/g, " ")}
                  {c.exceptionsSummary && c.exceptionsSummary !== "None." && (
                    <span> · exceptions: {c.exceptionsSummary}</span>
                  )}
                </div>
              </div>
            ))}
            {clauses.length === 0 && (
              <EmptyState title="No clauses" body="This charter has no active clauses." />
            )}
          </div>
        </div>

        {/* Right: challenge timeline */}
        <div>
          <SectionTitle sub="Every challenge and verdict is public.">
            Consistency Record
          </SectionTitle>
          {challenges.length === 0 ? (
            <EmptyState
              title="No challenges yet"
              body="This persona has no challenges yet. Its public consistency record is clean."
            />
          ) : (
            <div className="space-y-3">
              {challenges.map((ch) => (
                <Link
                  key={ch.challengeId}
                  href={`/challenge/${ch.challengeId}`}
                  className="panel p-4 block hover:border-violet/50 transition"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="mono text-xs text-slate">{ch.challengeId}</span>
                    {ch.finalVerdict ? (
                      <VerdictRibbon verdict={ch.finalVerdict} />
                    ) : (
                      <StatusBadge status={ch.status} />
                    )}
                  </div>
                  <p className="text-sm text-slate line-clamp-2 leading-relaxed">
                    {ch.disputedAction}
                  </p>
                  <div className="mono text-[11px] text-slate mt-2">
                    {new Date(ch.createdAt).toLocaleDateString()} · clause {ch.clauseId}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
