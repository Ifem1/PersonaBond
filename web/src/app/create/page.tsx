"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useWallet } from "@/lib/wallet";
import { createPersona, addClause, createExamplePersonaWithDemo } from "@/lib/protocol";
import { isLiveMode } from "@/lib/genlayer";
import {
  PERSONA_TYPE_LABELS,
  PersonaType,
  CLAUSE_CATEGORIES,
} from "@/lib/types";
import {
  PrimaryButton,
  GhostButton,
  Field,
  inputCls,
  StatusBadge,
} from "@/components/ui";

type DraftClause = {
  category: string;
  text: string;
  strictness: "strict" | "moderate" | "flexible";
  exceptionsSummary: string;
};

const STEPS = [
  "Identity",
  "Values",
  "Commitments",
  "Exceptions & Evidence",
  "Review & Publish",
];

const CLAUSE_EXAMPLES = [
  "I disclose paid sponsorships clearly in posts where I promote a product.",
  "When representing this DAO publicly, I do not misrepresent official governance decisions.",
  "This AI agent does not present speculation as established fact.",
  "This brand does not use fear-based marketing.",
];

// Demo content matching the "Ethical Creator" persona from the product spec.
// Used to prefill the form so you can test the full flow without writing
// your own charter first.
const EXAMPLE_PERSONA = {
  name: "Ethical Creator",
  type: "creator" as PersonaType,
  summary:
    "A content creator publicly bonded to honest promotion: sponsorships are always disclosed, gambling is never promoted, and major errors are corrected in public.",
  values: ["Honesty", "Disclosure", "Audience Safety", "Accountability"],
  clauses: [
    {
      category: "sponsorship_disclosure",
      text: "I disclose paid sponsorships clearly in all posts where I promote a product.",
      strictness: "strict" as const,
      exceptionsSummary: "None.",
    },
    {
      category: "content_boundaries",
      text: "I do not promote gambling products of any kind.",
      strictness: "strict" as const,
      exceptionsSummary: "None.",
    },
    {
      category: "ethics",
      text: "I publicly correct major factual errors within seven days of learning about them.",
      strictness: "moderate" as const,
      exceptionsSummary: "Minor typos and trivial slips excluded.",
    },
  ],
  evidenceSources:
    "Public posts on X, YouTube uploads, sponsorship/campaign pages, blog posts.",
};

// The demo scenario from the product spec: a resolved persona_breach
// example, auto-submitted (and in local mode, auto-resolved) right after
// publishing the example persona, so "Use example data" shows a finished
// result instead of an empty record.
const EXAMPLE_DEMO = {
  disputedAction:
    "The creator posted a strong recommendation for a trading app without any sponsorship disclosure, but the app later listed the creator as a paid campaign partner.",
  evidenceUri: "https://example.com/post/original-recommendation",
  explanation:
    "The charter commits to disclosing all paid sponsorships. The campaign partner page shows this was a paid engagement, yet the post carries no disclosure.",
};

export default function CreatePersonaPage() {
  const router = useRouter();
  const { address, connect, connecting } = useWallet();
  const [step, setStep] = useState(0);
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState("");

  const [name, setName] = useState("");
  const [type, setType] = useState<PersonaType>("creator");
  const [summary, setSummary] = useState("");
  const [values, setValues] = useState<string[]>([]);
  const [valueInput, setValueInput] = useState("");
  const [clauses, setClauses] = useState<DraftClause[]>([]);
  const [clause, setClause] = useState<DraftClause>({
    category: "ethics",
    text: "",
    strictness: "strict",
    exceptionsSummary: "",
  });
  const [evidenceSources, setEvidenceSources] = useState("");

  const addValue = () => {
    const v = valueInput.trim();
    if (v && !values.includes(v)) setValues([...values, v]);
    setValueInput("");
  };

  const addDraftClause = () => {
    if (clause.text.trim().length < 15) {
      setError("A clause must be a specific, judgeable commitment (min 15 characters).");
      return;
    }
    setError("");
    setClauses([...clauses, { ...clause, text: clause.text.trim() }]);
    setClause({ category: clause.category, text: "", strictness: "strict", exceptionsSummary: "" });
  };

  const [isExample, setIsExample] = useState(false);

  const fillExample = () => {
    setName(EXAMPLE_PERSONA.name);
    setType(EXAMPLE_PERSONA.type);
    setSummary(EXAMPLE_PERSONA.summary);
    setValues(EXAMPLE_PERSONA.values);
    setClauses(EXAMPLE_PERSONA.clauses);
    setEvidenceSources(EXAMPLE_PERSONA.evidenceSources);
    setIsExample(true);
    setError("");
  };

  const validationIssues = (): string[] => {
    const issues: string[] = [];
    if (name.trim().length < 2) issues.push("Persona name is required.");
    if (summary.trim().length < 20)
      issues.push("Summary must be at least 20 characters.");
    if (values.length < 3) issues.push("Add at least three values.");
    if (clauses.length < 3) issues.push("Add at least three clauses.");
    return issues;
  };

  const publish = async () => {
    const issues = validationIssues();
    if (issues.length > 0) {
      setError(issues.join(" "));
      return;
    }
    if (!address) {
      await connect();
      return;
    }
    setPublishing(true);
    setError("");
    try {
      const base = {
        owner: address,
        name: name.trim(),
        type,
        summary: summary.trim(),
        values,
        charterUri: `local://charter/${encodeURIComponent(name.trim())}`,
        charterHash: "0x" + Math.random().toString(16).slice(2, 10),
      };
      let personaId: string;
      if (isExample) {
        const result = await createExamplePersonaWithDemo({
          ...base,
          clauses,
          demoDisputedAction: EXAMPLE_DEMO.disputedAction,
          demoEvidenceUri: EXAMPLE_DEMO.evidenceUri,
          demoExplanation: EXAMPLE_DEMO.explanation,
        });
        personaId = result.personaId;
      } else {
        personaId = await createPersona(base);
        for (const c of clauses) {
          await addClause({ personaId, ...c });
        }
      }
      router.push(`/persona/${personaId}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Publish failed");
      setPublishing(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
      <h1 className="text-3xl font-bold tracking-tight mb-2">
        Create Persona Charter
      </h1>
      <div className="flex items-start justify-between gap-4 mb-10">
        <p className="text-slate">
          A guided charter builder. Every clause you write is a public
          commitment that GenLayer validators can judge later. Jump between
          sections freely — nothing is required until you publish.
        </p>
        <GhostButton onClick={fillExample}>Use example data</GhostButton>
      </div>

      {/* Stepper — every step is clickable, nothing blocks navigation */}
      <div className="flex items-center gap-2 mb-10 overflow-x-auto pb-2">
        {STEPS.map((s, i) => (
          <div key={s} className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setStep(i)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs border transition ${
                i === step
                  ? "border-violet bg-violet/15 text-soft"
                  : "border-smoke text-slate hover:text-soft hover:border-violet/40"
              }`}
            >
              <span className="mono">{i + 1}</span> {s}
            </button>
            {i < STEPS.length - 1 && <span className="text-smoke">—</span>}
          </div>
        ))}
      </div>

      <div className="panel panel-glow p-6 sm:p-8 space-y-6">
        {step === 0 && (
          <>
            <Field label="Persona name" hint="The public name this charter is bonded to.">
              <input
                className={inputCls}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Neutral Research Agent"
              />
            </Field>
            <Field label="Persona type">
              <select
                className={inputCls}
                value={type}
                onChange={(e) => setType(e.target.value as PersonaType)}
              >
                {Object.entries(PERSONA_TYPE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </Field>
            <Field
              label="What does this persona publicly stand for?"
              hint="A short public summary shown on the persona profile (min 20 characters)."
            >
              <textarea
                className={`${inputCls} min-h-28`}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="This persona stands for…"
              />
            </Field>
          </>
        )}

        {step === 1 && (
          <>
            <Field
              label="Core values"
              hint="Add at least three values. These appear as public tags on the persona."
            >
              <div className="flex gap-2">
                <input
                  className={inputCls}
                  value={valueInput}
                  onChange={(e) => setValueInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addValue())}
                  placeholder="e.g. Transparency"
                />
                <GhostButton onClick={addValue}>Add</GhostButton>
              </div>
            </Field>
            <div className="flex flex-wrap gap-2">
              {values.map((v) => (
                <span
                  key={v}
                  className="px-3 py-1 rounded-full bg-violet/10 border border-violet/30 text-violet text-sm flex items-center gap-2"
                >
                  {v}
                  <button
                    onClick={() => setValues(values.filter((x) => x !== v))}
                    className="hover:text-breach"
                  >
                    ×
                  </button>
                </span>
              ))}
              {values.length === 0 && (
                <span className="text-sm text-slate">No values added yet.</span>
              )}
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <div className="bg-ink border border-smoke rounded-xl p-4 text-sm text-slate">
              <div className="text-soft font-medium mb-2">
                Write judgeable clauses
              </div>
              <p className="mb-2">
                “I am a good person” cannot be judged. A strong clause names a
                specific behaviour. Examples:
              </p>
              <ul className="space-y-1 text-xs">
                {CLAUSE_EXAMPLES.map((e) => (
                  <li key={e} className="pl-3 border-l border-violet/40">{e}</li>
                ))}
              </ul>
            </div>

            <Field label="Clause text" hint="What action would clearly contradict this persona?">
              <textarea
                className={`${inputCls} min-h-20`}
                value={clause.text}
                onChange={(e) => setClause({ ...clause, text: e.target.value })}
                placeholder="I disclose paid sponsorships clearly in…"
              />
            </Field>
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Category">
                <select
                  className={inputCls}
                  value={clause.category}
                  onChange={(e) => setClause({ ...clause, category: e.target.value })}
                >
                  {CLAUSE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c.replace(/_/g, " ")}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Strictness">
                <select
                  className={inputCls}
                  value={clause.strictness}
                  onChange={(e) =>
                    setClause({ ...clause, strictness: e.target.value as DraftClause["strictness"] })
                  }
                >
                  <option value="strict">Strict — no exceptions tolerated</option>
                  <option value="moderate">Moderate — context matters</option>
                  <option value="flexible">Flexible — direction, not rule</option>
                </select>
              </Field>
            </div>
            <Field
              label="Allowed exceptions (optional)"
              hint="Are there any justified exceptions? Declaring them now protects you later."
            >
              <input
                className={inputCls}
                value={clause.exceptionsSummary}
                onChange={(e) => setClause({ ...clause, exceptionsSummary: e.target.value })}
                placeholder="e.g. Clearly labelled hypotheticals are permitted."
              />
            </Field>
            <GhostButton onClick={addDraftClause}>+ Add clause to charter</GhostButton>

            <div className="space-y-2">
              {clauses.map((c, i) => (
                <div key={i} className="bg-ink border border-smoke rounded-xl p-4 flex items-start justify-between gap-3">
                  <div>
                    <div className="text-sm">{c.text}</div>
                    <div className="mono text-xs text-slate mt-1">
                      {c.category} · {c.strictness}
                      {c.exceptionsSummary && ` · exceptions: ${c.exceptionsSummary}`}
                    </div>
                  </div>
                  <button
                    onClick={() => setClauses(clauses.filter((_, j) => j !== i))}
                    className="text-slate hover:text-breach"
                  >
                    ×
                  </button>
                </div>
              ))}
              <div className="text-xs text-slate">
                {clauses.length}/3 minimum clauses added.
              </div>
            </div>
          </>
        )}

        {step === 3 && (
          <Field
            label="What sources can be used as evidence?"
            hint="Public sources challengers may cite against this charter — social posts, governance votes, campaign pages, published outputs."
          >
            <textarea
              className={`${inputCls} min-h-28`}
              value={evidenceSources}
              onChange={(e) => setEvidenceSources(e.target.value)}
              placeholder="e.g. Public posts on X, YouTube uploads, DAO forum posts, on-chain votes…"
            />
          </Field>
        )}

        {step === 4 && (
          <div className="space-y-6">
            <div>
              <div className="flex items-center gap-3 mb-1">
                <h2 className="text-xl font-semibold">{name}</h2>
                <StatusBadge status="active" />
              </div>
              <div className="mono text-xs text-slate">
                {PERSONA_TYPE_LABELS[type]} · starts at trust score 100
              </div>
            </div>
            <p className="text-sm text-slate leading-relaxed">{summary}</p>
            <div className="flex flex-wrap gap-2">
              {values.map((v) => (
                <span key={v} className="px-2.5 py-0.5 rounded-md bg-violet/10 border border-violet/20 text-violet text-xs">
                  {v}
                </span>
              ))}
            </div>
            <div className="space-y-2">
              {clauses.map((c, i) => (
                <div key={i} className="bg-ink border border-smoke rounded-xl p-4">
                  <div className="text-sm">{c.text}</div>
                  <div className="mono text-xs text-slate mt-1">
                    {c.category} · {c.strictness}
                  </div>
                </div>
              ))}
            </div>
            {isExample && (
              <div className="bg-cyan/5 border border-cyan/30 rounded-xl p-4 text-sm text-cyan/90">
                {isLiveMode
                  ? "This is example data: publishing will also submit a real demo challenge on-chain (signed by a separate throwaway account, since a persona can't challenge itself). Trigger consensus resolution yourself from the challenge room afterward."
                  : "This is example data: publishing will also generate one resolved demo challenge, so you immediately see a full verdict on the persona page."}
              </div>
            )}
            <div className="bg-gold/5 border border-gold/30 rounded-xl p-4 text-sm text-gold/90">
              Publishing registers this charter on GenLayer. From that moment,
              anyone can challenge whether your public actions stay consistent
              with these clauses.
            </div>
            {validationIssues().length > 0 && (
              <ul className="text-sm text-breach space-y-1">
                {validationIssues().map((issue) => (
                  <li key={issue}>· {issue}</li>
                ))}
              </ul>
            )}
            {!address && (
              <div className="text-sm text-slate">
                Connect a wallet to publish this persona.
              </div>
            )}
          </div>
        )}

        {error && <div className="text-sm text-breach">{error}</div>}

        <div className="flex items-center justify-between pt-4 border-t border-smoke/60">
          <GhostButton onClick={() => setStep(Math.max(0, step - 1))} disabled={step === 0}>
            Back
          </GhostButton>
          {step < STEPS.length - 1 ? (
            <PrimaryButton onClick={() => setStep(step + 1)}>
              Continue
            </PrimaryButton>
          ) : address ? (
            <PrimaryButton onClick={publish} disabled={publishing}>
              {publishing
                ? isExample
                  ? isLiveMode
                    ? "Publishing + submitting demo challenge on-chain…"
                    : "Publishing + generating demo result…"
                  : "Publishing on GenLayer…"
                : "Publish Persona"}
            </PrimaryButton>
          ) : (
            <PrimaryButton onClick={connect} disabled={connecting}>
              {connecting ? "Connecting…" : "Connect Wallet to Publish"}
            </PrimaryButton>
          )}
        </div>
      </div>
    </div>
  );
}
