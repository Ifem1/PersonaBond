"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  getPersona,
  getPersonaClauses,
  submitChallenge,
  getPersonaChallenges,
} from "@/lib/protocol";
import { Persona, Clause } from "@/lib/types";
import { useWallet } from "@/lib/wallet";
import { PrimaryButton, Field, inputCls, EmptyState } from "@/components/ui";

export default function ChallengePersonaPage() {
  const { personaId } = useParams<{ personaId: string }>();
  const router = useRouter();
  const { address, connect, connecting } = useWallet();

  const [persona, setPersona] = useState<Persona | null>(null);
  const [clauses, setClauses] = useState<Clause[]>([]);
  const [clauseId, setClauseId] = useState("");
  const [disputedAction, setDisputedAction] = useState("");
  const [evidenceUri, setEvidenceUri] = useState("");
  const [evidenceHash, setEvidenceHash] = useState("");
  const [contextUri, setContextUri] = useState("");
  const [severity, setSeverity] = useState<"low" | "medium" | "high">("medium");
  const [explanation, setExplanation] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    (async () => {
      const [p, c] = await Promise.all([
        getPersona(personaId),
        getPersonaClauses(personaId),
      ]);
      setPersona(p ?? null);
      setClauses(c.filter((cl) => cl.active));
    })();
  }, [personaId]);

  if (!persona) {
    return (
      <div className="max-w-2xl mx-auto px-6 py-24">
        <EmptyState title="Persona not found" body="This persona id does not exist in the registry." />
      </div>
    );
  }

  const validate = (): string => {
    if (!clauseId) return "Select the specific clause you believe was violated.";
    if (disputedAction.trim().length < 30)
      return "Describe the specific public action (at least 30 characters). Vague accusations are not accepted.";
    if (!evidenceUri.trim().startsWith("http"))
      return "A public evidence URL is required.";
    if (explanation.trim().length < 60)
      return "Explain the contradiction in at least 60 characters. The validators judge the contradiction, not the sentiment.";
    return "";
  };

  const submit = async () => {
    const v = validate();
    if (v) {
      setError(v);
      return;
    }
    if (!address) {
      await connect();
      return;
    }
    if (address.toLowerCase() === persona.owner.toLowerCase()) {
      setError("Persona owners cannot challenge their own persona.");
      return;
    }
    setSubmitting(true);
    try {
      let id = await submitChallenge({
        personaId,
        clauseId,
        challenger: address,
        disputedAction: disputedAction.trim(),
        evidenceUri: evidenceUri.trim(),
        evidenceHash: evidenceHash.trim(),
        contextUri: contextUri.trim(),
        allegedSeverity: severity,
        explanation: explanation.trim(),
      });
      if (!id) {
        const challenges = await getPersonaChallenges(personaId);
        id = challenges[0]?.challengeId ?? "";
      }
      router.push(`/challenge/${id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Submission failed");
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
      <h1 className="text-3xl font-bold tracking-tight mb-2">
        Challenge Consistency
      </h1>
      <p className="text-slate mb-6">
        Against <span className="text-soft font-medium">{persona.name}</span>
      </p>

      <div className="bg-ink border border-smoke rounded-xl p-4 mb-8 text-sm text-slate">
        A strong challenge must identify a{" "}
        <span className="text-soft">specific persona clause</span>, a{" "}
        <span className="text-soft">specific public action</span>, and{" "}
        <span className="text-soft">public evidence</span> that shows the
        contradiction.
      </div>

      <div className="panel panel-glow p-6 sm:p-8 space-y-6">
        <Field label="Which clause was violated?">
          <select
            className={inputCls}
            value={clauseId}
            onChange={(e) => setClauseId(e.target.value)}
          >
            <option value="">Select a clause…</option>
            {clauses.map((c) => (
              <option key={c.clauseId} value={c.clauseId}>
                [{c.clauseId}] {c.text}
              </option>
            ))}
          </select>
        </Field>

        <Field
          label="Disputed action"
          hint="Describe the specific public action — what happened, where, and when."
        >
          <textarea
            className={`${inputCls} min-h-24`}
            value={disputedAction}
            onChange={(e) => setDisputedAction(e.target.value)}
            placeholder="The persona owner posted…"
          />
        </Field>

        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Evidence URL" hint="A public, reviewable source.">
            <input
              className={inputCls}
              value={evidenceUri}
              onChange={(e) => setEvidenceUri(e.target.value)}
              placeholder="https://…"
            />
          </Field>
          <Field label="Evidence hash (optional)" hint="Hash of an archived copy, if available.">
            <input
              className={inputCls}
              value={evidenceHash}
              onChange={(e) => setEvidenceHash(e.target.value)}
              placeholder="0x…"
            />
          </Field>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Context URL (optional)" hint="Additional context strengthens the evidence quality.">
            <input
              className={inputCls}
              value={contextUri}
              onChange={(e) => setContextUri(e.target.value)}
              placeholder="https://…"
            />
          </Field>
          <Field label="Alleged severity">
            <select
              className={inputCls}
              value={severity}
              onChange={(e) => setSeverity(e.target.value as typeof severity)}
            >
              <option value="low">Low — worth a note</option>
              <option value="medium">Medium — meaningful inconsistency</option>
              <option value="high">High — clear breach of a core commitment</option>
            </select>
          </Field>
        </div>

        <Field
          label="Explain the contradiction"
          hint="Why does this action contradict the selected clause? Minimum 60 characters."
        >
          <textarea
            className={`${inputCls} min-h-28`}
            value={explanation}
            onChange={(e) => setExplanation(e.target.value)}
            placeholder="The clause commits to… but the action shows…"
          />
        </Field>

        {error && <div className="text-sm text-breach">{error}</div>}

        <div className="bg-gold/5 border border-gold/30 rounded-xl p-4 text-sm text-gold/90">
          PersonaBond only judges whether a specific action violated a specific
          persona clause. It does not judge whether someone is good or bad.
          Misleading or context-stripping challenges can themselves be ruled
          bad-faith.
        </div>

        {address ? (
          <PrimaryButton onClick={submit} disabled={submitting}>
            {submitting ? "Recording challenge…" : "Submit Challenge"}
          </PrimaryButton>
        ) : (
          <PrimaryButton onClick={connect} disabled={connecting}>
            {connecting ? "Connecting…" : "Connect Wallet to Submit"}
          </PrimaryButton>
        )}
      </div>
    </div>
  );
}
