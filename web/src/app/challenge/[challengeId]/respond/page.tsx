"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  getChallenge,
  getPersona,
  getClause,
  submitOwnerResponse,
} from "@/lib/protocol";
import { Challenge, Persona, Clause } from "@/lib/types";
import { useWallet } from "@/lib/wallet";
import { PrimaryButton, Field, inputCls, EmptyState } from "@/components/ui";

export default function OwnerResponsePage() {
  const { challengeId } = useParams<{ challengeId: string }>();
  const router = useRouter();
  const { address, connect, connecting } = useWallet();

  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [persona, setPersona] = useState<Persona | null>(null);
  const [clause, setClause] = useState<Clause | null>(null);

  const [explanation, setExplanation] = useState("");
  const [contextUri, setContextUri] = useState("");
  const [correction, setCorrection] = useState("");
  const [claimsException, setClaimsException] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    (async () => {
      const ch = (await getChallenge(challengeId)) ?? null;
      setChallenge(ch);
      if (ch) {
        const [p, cl] = await Promise.all([
          getPersona(ch.personaId),
          getClause(ch.clauseId),
        ]);
        setPersona(p ?? null);
        setClause(cl ?? null);
      }
    })();
  }, [challengeId]);

  if (!challenge || !persona || !clause) {
    return (
      <div className="max-w-2xl mx-auto px-6 py-24">
        <EmptyState title="Challenge not found" body="This challenge id does not exist in the registry." />
      </div>
    );
  }

  const isOwner = address?.toLowerCase() === persona.owner.toLowerCase();

  const submit = async () => {
    if (explanation.trim().length < 40) {
      setError("Your explanation should give validators real context (min 40 characters).");
      return;
    }
    setSubmitting(true);
    try {
      await submitOwnerResponse({
        challengeId,
        explanation: explanation.trim(),
        contextUri: contextUri.trim(),
        correction: correction.trim(),
        claimsException,
        submittedAt: Date.now(),
      });
      router.push(`/challenge/${challengeId}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Submission failed");
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
      <h1 className="text-3xl font-bold tracking-tight mb-2">Respond to Challenge</h1>
      <p className="text-slate mb-8">
        Nuance helps. Validators read your response before reaching a verdict
        — context, corrections, and claimed exceptions all shape the outcome.
      </p>

      <div className="panel p-5 mb-8 border-l-2 border-l-violet">
        <div className="mono text-xs text-cyan mb-2">
          {challenge.challengeId} · clause {clause.clauseId}
        </div>
        <p className="text-sm mb-3">{clause.text}</p>
        <p className="text-sm text-slate">
          <span className="text-soft">Disputed action:</span>{" "}
          {challenge.disputedAction}
        </p>
      </div>

      {!isOwner && (
        <div className="bg-gold/5 border border-gold/30 rounded-xl p-4 mb-6 text-sm text-gold/90">
          {address
            ? "The connected wallet is not the owner of this persona. Only the persona owner can respond."
            : "Connect the persona owner's wallet to respond."}
        </div>
      )}

      <div className="panel panel-glow p-6 sm:p-8 space-y-6">
        <Field
          label="Your explanation"
          hint="What actually happened, in your own words? Defensiveness rarely helps; context does."
        >
          <textarea
            className={`${inputCls} min-h-32`}
            value={explanation}
            onChange={(e) => setExplanation(e.target.value)}
            placeholder="Here is the full context of what happened…"
          />
        </Field>

        <Field label="Context link (optional)" hint="A public link that supports your account.">
          <input
            className={inputCls}
            value={contextUri}
            onChange={(e) => setContextUri(e.target.value)}
            placeholder="https://…"
          />
        </Field>

        <Field
          label="Correction or apology (optional)"
          hint="If the action did drift, a public correction is part of the record — and validators weigh it."
        >
          <input
            className={inputCls}
            value={correction}
            onChange={(e) => setCorrection(e.target.value)}
            placeholder="e.g. I posted a corrected version on…"
          />
        </Field>

        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={claimsException}
            onChange={(e) => setClaimsException(e.target.checked)}
            className="mt-1 accent-[#7c5cff]"
          />
          <div>
            <div className="text-sm font-medium">Claim a charter exception</div>
            <div className="text-xs text-slate mt-0.5">
              Check this if the action falls under an exception your charter
              explicitly allows.
              {clause.exceptionsSummary && clause.exceptionsSummary !== "None." && (
                <> Declared for this clause: “{clause.exceptionsSummary}”</>
              )}
            </div>
          </div>
        </label>

        {error && <div className="text-sm text-breach">{error}</div>}

        {address ? (
          <PrimaryButton onClick={submit} disabled={submitting || !isOwner}>
            {submitting ? "Recording response…" : "Submit Response"}
          </PrimaryButton>
        ) : (
          <PrimaryButton onClick={connect} disabled={connecting}>
            {connecting ? "Connecting…" : "Connect Wallet"}
          </PrimaryButton>
        )}
      </div>
    </div>
  );
}
