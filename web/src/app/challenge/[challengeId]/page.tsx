"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  getChallenge,
  getPersona,
  getClause,
  getVerdict,
  getOwnerResponse,
  requestResolution,
} from "@/lib/protocol";
import {
  Challenge,
  Persona,
  Clause,
  VerdictRecord,
  OwnerResponse,
  VERDICT_META,
  shortAddress,
} from "@/lib/types";
import { useWallet } from "@/lib/wallet";
import {
  VerdictRibbon,
  StatusBadge,
  PrimaryButton,
  GhostButton,
  EmptyState,
  SectionTitle,
} from "@/components/ui";

const TIMELINE = [
  "Challenge submitted",
  "Owner response window",
  "Consensus review",
  "Verdict reached",
  "Trust score updated",
];

export default function ChallengeRoomPage() {
  const { challengeId } = useParams<{ challengeId: string }>();
  const { address } = useWallet();

  const [challenge, setChallenge] = useState<Challenge | null | undefined>(undefined);
  const [persona, setPersona] = useState<Persona | null>(null);
  const [clause, setClause] = useState<Clause | null>(null);
  const [verdict, setVerdict] = useState<VerdictRecord | null>(null);
  const [response, setResponse] = useState<OwnerResponse | null>(null);
  const [resolving, setResolving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    const refresh = async () => {
      const ch = (await getChallenge(challengeId)) ?? null;
      if (cancelled) return;
      setChallenge(ch);
      if (ch) {
        const [p, cl, v, r] = await Promise.all([
          getPersona(ch.personaId),
          getClause(ch.clauseId),
          getVerdict(challengeId),
          getOwnerResponse(challengeId),
        ]);
        if (cancelled) return;
        setPersona(p ?? null);
        setClause(cl ?? null);
        setVerdict(v ?? null);
        setResponse(r ?? null);
      }
    };
    refresh();
    window.addEventListener("personabond-update", refresh);
    return () => {
      cancelled = true;
      window.removeEventListener("personabond-update", refresh);
    };
  }, [challengeId]);

  if (challenge === undefined) {
    return <div className="max-w-5xl mx-auto px-6 py-20"><div className="panel h-64 animate-pulse" /></div>;
  }
  if (!challenge || !persona || !clause) {
    return (
      <div className="max-w-2xl mx-auto px-6 py-24">
        <EmptyState title="Challenge not found" body="This challenge id does not exist in the registry." />
      </div>
    );
  }

  const stage = verdict
    ? 5
    : resolving
    ? 3
    : response
    ? 2
    : 1;

  const isOwner = address?.toLowerCase() === persona.owner.toLowerCase();

  const resolve = async () => {
    setResolving(true);
    setError("");
    try {
      await requestResolution(challengeId);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Resolution failed");
    } finally {
      setResolving(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12">
      {/* Header */}
      <div className="mb-8">
        <div className="mono text-xs text-slate mb-2">{challenge.challengeId}</div>
        <h1 className="text-3xl font-bold tracking-tight mb-3">Challenge Room</h1>
        <div className="flex items-center gap-3 flex-wrap">
          <Link
            href={`/persona/${persona.personaId}`}
            className="text-violet hover:underline text-sm"
          >
            {persona.name}
          </Link>
          {challenge.finalVerdict ? (
            <VerdictRibbon verdict={challenge.finalVerdict} />
          ) : (
            <StatusBadge status={challenge.status} />
          )}
        </div>
      </div>

      {/* Timeline */}
      <div className="panel p-5 mb-8 overflow-x-auto">
        <div className="flex items-center gap-3 min-w-max">
          {TIMELINE.map((t, i) => {
            const done = i < stage;
            const current = i === stage - 1 && !verdict;
            return (
              <div key={t} className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] mono border ${
                      done
                        ? "bg-violet/20 border-violet text-violet"
                        : "border-smoke text-slate"
                    } ${current ? "animate-pulse" : ""}`}
                  >
                    {done ? "✓" : i + 1}
                  </span>
                  <span className={`text-xs ${done ? "text-soft" : "text-slate"}`}>
                    {t}
                  </span>
                </div>
                {i < TIMELINE.length - 1 && <span className="text-smoke">→</span>}
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid lg:grid-cols-[1fr_380px] gap-8">
        <div className="space-y-8">
          {/* Disputed clause */}
          <section>
            <SectionTitle>Disputed Clause</SectionTitle>
            <div className="panel p-5 border-l-2 border-l-violet">
              <div className="mono text-xs text-cyan mb-2">
                {clause.clauseId} · {clause.category.replace(/_/g, " ")} · {clause.strictness}
              </div>
              <p className="text-sm leading-relaxed">{clause.text}</p>
              {clause.exceptionsSummary && clause.exceptionsSummary !== "None." && (
                <p className="text-xs text-slate mt-2">
                  Declared exceptions: {clause.exceptionsSummary}
                </p>
              )}
            </div>
          </section>

          {/* Challenger argument */}
          <section>
            <SectionTitle>Challenger&apos;s Argument</SectionTitle>
            <div className="panel p-5 space-y-4">
              <div>
                <div className="text-xs uppercase tracking-widest text-slate mono mb-1.5">
                  Disputed action
                </div>
                <p className="text-sm leading-relaxed">{challenge.disputedAction}</p>
              </div>
              <div>
                <div className="text-xs uppercase tracking-widest text-slate mono mb-1.5">
                  Why it contradicts the clause
                </div>
                <p className="text-sm leading-relaxed text-slate">
                  {challenge.explanation}
                </p>
              </div>
              <div className="mono text-xs text-slate pt-3 border-t border-smoke/60">
                submitted by {shortAddress(challenge.challenger)} · alleged severity:{" "}
                <span className={
                  challenge.allegedSeverity === "high" ? "text-breach" :
                  challenge.allegedSeverity === "medium" ? "text-gold" : "text-slate"
                }>{challenge.allegedSeverity}</span>
              </div>
            </div>
          </section>

          {/* Evidence */}
          <section>
            <SectionTitle>Evidence</SectionTitle>
            <div className="space-y-2">
              <EvidenceCapsule
                label="Primary evidence"
                uri={challenge.evidenceUri}
                hash={challenge.evidenceHash}
                by={challenge.challenger}
                at={challenge.createdAt}
              />
              {challenge.contextUri && (
                <EvidenceCapsule
                  label="Context"
                  uri={challenge.contextUri}
                  hash=""
                  by={challenge.challenger}
                  at={challenge.createdAt}
                />
              )}
            </div>
          </section>

          {/* Owner response */}
          <section>
            <SectionTitle>Owner Response</SectionTitle>
            {response ? (
              <div className="panel p-5 space-y-3 border-l-2 border-l-cyan">
                <p className="text-sm leading-relaxed">{response.explanation}</p>
                {response.correction && (
                  <p className="text-sm text-exception">
                    Correction: {response.correction}
                  </p>
                )}
                {response.claimsException && (
                  <p className="text-sm text-cyan">
                    The owner claims this action falls under a declared charter exception.
                  </p>
                )}
                {response.contextUri && (
                  <a
                    href={response.contextUri}
                    target="_blank"
                    rel="noreferrer"
                    className="mono text-xs text-violet hover:underline break-all"
                  >
                    {response.contextUri}
                  </a>
                )}
              </div>
            ) : (
              <div className="panel p-5">
                <p className="text-sm text-slate">
                  The persona owner has not responded yet. The challenge can
                  still proceed, but context may improve the final judgement.
                </p>
                {isOwner && !verdict && (
                  <div className="mt-4">
                    <GhostButton href={`/challenge/${challengeId}/respond`}>
                      Respond as Owner
                    </GhostButton>
                  </div>
                )}
              </div>
            )}
          </section>
        </div>

        {/* Right: consensus viewer */}
        <div className="space-y-6">
          <div className="panel panel-glow p-6 sticky top-24">
            <div className="mono text-xs text-violet uppercase tracking-widest mb-4">
              GenLayer Consensus
            </div>

            {verdict ? (
              <div className="space-y-5">
                <VerdictRibbon verdict={verdict.verdict} large />
                <p className="text-sm leading-relaxed text-slate">
                  {verdict.explanation}
                </p>
                <div className="space-y-3 text-sm">
                  <Metric label="Confidence" value={`${verdict.confidence}/100`} />
                  <Metric label="Severity score" value={`${verdict.severityScore}/100`} />
                  <Metric label="Evidence quality" value={verdict.evidenceQuality} />
                  <Metric label="Persona alignment" value={verdict.personaAlignment} />
                  <Metric label="Recommended action" value={verdict.recommendedAction.replace(/_/g, " ")} />
                  <Metric
                    label="Trust score impact"
                    value={
                      VERDICT_META[verdict.verdict].scoreDelta === 0
                        ? "no change"
                        : `${VERDICT_META[verdict.verdict].scoreDelta} points`
                    }
                  />
                </div>
                <div className="mono text-[11px] text-slate pt-3 border-t border-smoke/60">
                  resolved {new Date(verdict.resolvedAt).toLocaleString()}
                  <br />
                  final record · {challenge.challengeId}
                </div>
              </div>
            ) : resolving ? (
              <div className="text-center py-8">
                <div className="w-10 h-10 mx-auto mb-4 rounded-full border-2 border-violet border-t-transparent animate-spin" />
                <p className="text-sm text-slate">
                  Validators are reviewing the charter, the action, the
                  evidence, and the response…
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <p className="text-sm text-slate leading-relaxed">
                  GenLayer consensus has not resolved this challenge yet. The
                  final record will appear here once validators complete
                  review.
                </p>
                <div className="text-xs text-slate">
                  {response
                    ? "Owner response received — ready for review."
                    : "Awaiting owner response — resolution can proceed without one."}
                </div>
                <PrimaryButton onClick={resolve}>
                  Request GenLayer Resolution
                </PrimaryButton>
                {error && <div className="text-sm text-breach">{error}</div>}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between items-center">
      <span className="text-slate">{label}</span>
      <span className="mono text-xs">{value}</span>
    </div>
  );
}

function EvidenceCapsule({
  label,
  uri,
  hash,
  by,
  at,
}: {
  label: string;
  uri: string;
  hash: string;
  by: string;
  at: number;
}) {
  return (
    <div className="panel p-4 flex items-start justify-between gap-4">
      <div className="min-w-0">
        <div className="text-xs uppercase tracking-widest text-slate mono mb-1">
          {label}
        </div>
        <a
          href={uri}
          target="_blank"
          rel="noreferrer"
          className="text-sm text-violet hover:underline break-all"
        >
          {uri}
        </a>
        <div className="mono text-[11px] text-slate mt-1.5">
          by {shortAddress(by)} · {new Date(at).toLocaleDateString()}
          {hash && <> · hash {hash}</>}
        </div>
      </div>
      <span
        className={`shrink-0 text-[10px] mono uppercase tracking-wider px-2 py-0.5 rounded-full border ${
          hash
            ? "text-exception border-exception/40 bg-exception/10"
            : "text-slate border-slate/40 bg-slate/10"
        }`}
      >
        {hash ? "hashed" : "link only"}
      </span>
    </div>
  );
}
