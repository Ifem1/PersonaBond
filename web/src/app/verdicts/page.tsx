"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { listVerdicts, getChallenge, getPersona, getClause } from "@/lib/protocol";
import { VerdictRecord, Verdict, VERDICT_META, Challenge, Persona, Clause } from "@/lib/types";
import { VerdictRibbon, EmptyState } from "@/components/ui";

type Row = { v: VerdictRecord; challenge: Challenge; persona: Persona; clause: Clause };

export default function VerdictArchivePage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Verdict | "all">("all");
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const refresh = async () => {
      const verdicts = await listVerdicts();
      const enriched = await Promise.all(
        verdicts.map(async (v) => {
          const challenge = await getChallenge(v.challengeId);
          if (!challenge) return null;
          const [persona, clause] = await Promise.all([
            getPersona(challenge.personaId),
            getClause(challenge.clauseId),
          ]);
          if (!persona || !clause) return null;
          return { v, challenge, persona, clause } as Row;
        })
      );
      if (cancelled) return;
      setRows(enriched.filter((r): r is Row => !!r));
      setLoaded(true);
    };
    refresh();
    window.addEventListener("personabond-update", refresh);
    return () => {
      cancelled = true;
      window.removeEventListener("personabond-update", refresh);
    };
  }, []);

  const filtered = rows
    .filter((r) => filter === "all" || r.v.verdict === filter)
    .filter(
      (r) =>
        !query ||
        r.persona.name.toLowerCase().includes(query.toLowerCase()) ||
        r.clause.text.toLowerCase().includes(query.toLowerCase()) ||
        r.v.explanation.toLowerCase().includes(query.toLowerCase())
    );

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
      <div className="mb-10">
        <h1 className="text-3xl font-bold tracking-tight mb-2">Verdict Archive</h1>
        <p className="text-slate">
          Every consensus verdict is a permanent public record.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 mb-8">
        <input
          className="flex-1 bg-ink border border-smoke rounded-xl px-4 py-2.5 text-sm placeholder:text-slate/50 focus:outline-none focus:border-violet/60"
          placeholder="Search personas, clauses, reasons…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select
          className="bg-ink border border-smoke rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-violet/60"
          value={filter}
          onChange={(e) => setFilter(e.target.value as Verdict | "all")}
        >
          <option value="all">All verdicts</option>
          {(Object.keys(VERDICT_META) as Verdict[]).map((v) => (
            <option key={v} value={v}>
              {VERDICT_META[v].label}
            </option>
          ))}
        </select>
      </div>

      {!loaded ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="panel h-28 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No verdicts found"
          body="No resolved challenges match this search. Verdicts appear here once GenLayer consensus resolves a challenge."
        />
      ) : (
        <div className="space-y-3">
          {filtered.map(({ v, challenge, persona, clause }) => (
            <Link
              key={v.challengeId}
              href={`/challenge/${v.challengeId}`}
              className="panel p-5 block hover:border-violet/50 transition"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                <div className="flex items-center gap-3 flex-wrap">
                  <VerdictRibbon verdict={v.verdict} />
                  <span className="font-medium">{persona.name}</span>
                </div>
                <div className="mono text-xs text-slate">
                  {new Date(v.resolvedAt).toLocaleDateString()} · confidence{" "}
                  {v.confidence} · severity {v.severityScore} · evidence{" "}
                  {v.evidenceQuality}
                </div>
              </div>
              <p className="text-sm text-slate leading-relaxed mb-2 line-clamp-2">
                <span className="text-soft">Clause:</span> {clause.text}
              </p>
              <p className="text-sm leading-relaxed line-clamp-2">
                {v.explanation}
              </p>
              <div className="mono text-[11px] text-slate mt-3">
                recommended action: {v.recommendedAction.replace(/_/g, " ")} ·{" "}
                {challenge.challengeId}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
