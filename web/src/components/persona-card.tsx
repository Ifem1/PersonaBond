"use client";

import Link from "next/link";
import { Persona, PERSONA_TYPE_LABELS, shortAddress, trustLabel } from "@/lib/types";
import { StatusBadge } from "./ui";

export function PersonaCard({
  persona,
  values,
}: {
  persona: Persona;
  values?: string[];
}) {
  const score = persona.trustScore;
  const scoreColor =
    score >= 75 ? "text-exception" : score >= 60 ? "text-gold" : "text-breach";
  const tags = values ?? persona.values ?? [];

  return (
    <Link
      href={`/persona/${persona.personaId}`}
      className="panel panel-glow p-5 flex flex-col gap-4 hover:border-violet/50 transition group"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[11px] uppercase tracking-widest text-slate mono mb-1">
            {PERSONA_TYPE_LABELS[persona.type]}
          </div>
          <h3 className="font-semibold text-lg leading-snug group-hover:text-violet transition truncate">
            {persona.name}
          </h3>
          <div className="mono text-xs text-slate mt-1">
            {shortAddress(persona.owner)}
          </div>
        </div>
        <div className="text-right shrink-0">
          <div className={`font-display text-3xl font-bold ${scoreColor}`}>
            {score}
          </div>
          <div className="text-[10px] text-slate uppercase tracking-wider">
            {trustLabel(score)}
          </div>
        </div>
      </div>

      <p className="text-sm text-slate leading-relaxed line-clamp-2">
        {persona.summary}
      </p>

      {tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {tags.slice(0, 4).map((v) => (
            <span
              key={v}
              className="px-2 py-0.5 rounded-md bg-violet/10 border border-violet/20 text-violet text-xs"
            >
              {v}
            </span>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between pt-2 border-t border-smoke/60 text-xs text-slate">
        <span>
          {persona.totalChallenges} challenge{persona.totalChallenges !== 1 && "s"}
          {" · "}
          {persona.confirmedBreaches} breach{persona.confirmedBreaches !== 1 && "es"}
        </span>
        <StatusBadge status={persona.status} />
      </div>
    </Link>
  );
}
