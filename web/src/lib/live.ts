// Maps the deployed PersonaBondProtocol contract's snake_case JSON records
// onto the frontend's camelCase types, and implements every protocol.ts
// operation as a real chain call via genlayer.ts. Used only when
// NEXT_PUBLIC_GENLAYER_CONTRACT is set (see genlayer.ts: isLiveMode).

import { contract } from "./genlayer";
import {
  Persona,
  Clause,
  Challenge,
  OwnerResponse,
  VerdictRecord,
  Verdict,
} from "./types";

function parseJson<T>(raw: string, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function toMillis(iso: string | undefined): number {
  if (!iso) return 0;
  const t = Date.parse(iso);
  return Number.isNaN(t) ? 0 : t;
}

// The deployed contract does not persist a "values" tag list (only
// persona_name/persona_type/summary/charter_uri/charter_hash) — the full
// charter document, including declared values, is meant to live off-chain
// at charter_uri. Until charter storage is wired up, live personas simply
// show no value tags.
function parsePersona(raw: Record<string, unknown>): Persona {
  return {
    personaId: String(raw.persona_id ?? ""),
    owner: String(raw.owner ?? ""),
    name: String(raw.persona_name ?? ""),
    type: (raw.persona_type as Persona["type"]) ?? "other",
    summary: String(raw.summary ?? ""),
    values: [],
    charterUri: String(raw.charter_uri ?? ""),
    charterHash: String(raw.charter_hash ?? ""),
    status: (raw.status as Persona["status"]) ?? "active",
    trustScore: Number(raw.trust_score ?? 100),
    totalChallenges: Number(raw.total_challenges ?? 0),
    confirmedBreaches: Number(raw.confirmed_breaches ?? 0),
    minorDrifts: Number(raw.minor_drifts ?? 0),
    severeBreaches: Number(raw.severe_breaches ?? 0),
    createdAt: toMillis(raw.created_at as string),
  };
}

function parseClause(raw: Record<string, unknown>): Clause {
  return {
    clauseId: String(raw.clause_id ?? ""),
    personaId: String(raw.persona_id ?? ""),
    category: String(raw.category ?? "other"),
    text: String(raw.text ?? ""),
    strictness: (raw.strictness as Clause["strictness"]) ?? "moderate",
    exceptionsSummary: String(raw.exceptions_summary ?? ""),
    active: Boolean(raw.active ?? true),
  };
}

function parseChallenge(raw: Record<string, unknown>): Challenge {
  return {
    challengeId: String(raw.challenge_id ?? ""),
    personaId: String(raw.persona_id ?? ""),
    clauseId: String(raw.clause_id ?? ""),
    challenger: String(raw.challenger ?? ""),
    disputedAction: String(raw.disputed_action ?? ""),
    evidenceUri: String(raw.evidence_uri ?? ""),
    evidenceHash: String(raw.evidence_hash ?? ""),
    contextUri: String(raw.context_uri ?? ""),
    allegedSeverity: (raw.alleged_severity as Challenge["allegedSeverity"]) ?? "medium",
    explanation: String(raw.explanation ?? ""),
    status: (raw.status as Challenge["status"]) ?? "submitted",
    createdAt: toMillis(raw.created_at as string),
    resolvedAt: toMillis(raw.resolved_at as string),
    finalVerdict: (raw.final_verdict as Verdict) || undefined,
    confidence: raw.confidence ? Number(raw.confidence) : undefined,
    shortReason: (raw.short_reason as string) || undefined,
  };
}

function parseVerdict(raw: Record<string, unknown>): VerdictRecord {
  return {
    challengeId: String(raw.challenge_id ?? ""),
    verdict: (raw.verdict as Verdict) ?? "insufficient_evidence",
    confidence: Number(raw.confidence ?? 0),
    severityScore: Number(raw.severity_score ?? 0),
    evidenceQuality: (raw.evidence_quality as VerdictRecord["evidenceQuality"]) ?? "weak",
    personaAlignment: (raw.persona_alignment as VerdictRecord["personaAlignment"]) ?? "unclear",
    explanation: String(raw.explanation ?? ""),
    recommendedAction: String(raw.recommended_action ?? "none"),
    resolvedAt: toMillis(raw.resolved_at as string),
  };
}

function parseResponse(raw: Record<string, unknown>): OwnerResponse {
  return {
    challengeId: String(raw.challenge_id ?? ""),
    explanation: String(raw.response_summary ?? ""),
    contextUri: String(raw.response_uri ?? ""),
    correction: "",
    claimsException: Boolean(raw.claims_exception ?? false),
    submittedAt: toMillis(raw.submitted_at as string),
  };
}

// ---------- reads ----------

export async function listPersonasLive(): Promise<Persona[]> {
  const raw = await contract.listPersonas();
  return parseJson<Record<string, unknown>[]>(raw, []).map(parsePersona);
}

export async function getPersonaLive(personaId: string): Promise<Persona | undefined> {
  const raw = await contract.getPersona(personaId);
  if (!raw) return undefined;
  return parsePersona(parseJson(raw, {}));
}

export async function getPersonaClausesLive(personaId: string): Promise<Clause[]> {
  const raw = await contract.getPersonaClauses(personaId);
  return parseJson<Record<string, unknown>[]>(raw, []).map(parseClause);
}

export async function getClauseLive(clauseId: string): Promise<Clause | undefined> {
  const raw = await contract.getClause(clauseId);
  if (!raw) return undefined;
  return parseClause(parseJson(raw, {}));
}

export async function getChallengeLive(challengeId: string): Promise<Challenge | undefined> {
  const raw = await contract.getChallenge(challengeId);
  if (!raw) return undefined;
  return parseChallenge(parseJson(raw, {}));
}

export async function getPersonaChallengesLive(personaId: string): Promise<Challenge[]> {
  const raw = await contract.getPersonaChallenges(personaId);
  const ids = parseJson<string[]>(raw, []);
  const challenges = await Promise.all(ids.map((id) => getChallengeLive(id)));
  return challenges
    .filter((c): c is Challenge => !!c)
    .sort((a, b) => b.createdAt - a.createdAt);
}

export async function listChallengesLive(): Promise<Challenge[]> {
  const personas = await listPersonasLive();
  const lists = await Promise.all(
    personas.map((p) => getPersonaChallengesLive(p.personaId))
  );
  return lists.flat().sort((a, b) => b.createdAt - a.createdAt);
}

export async function getVerdictLive(challengeId: string): Promise<VerdictRecord | undefined> {
  const raw = await contract.getVerdict(challengeId);
  if (!raw) return undefined;
  return parseVerdict(parseJson(raw, {}));
}

export async function listVerdictsLive(): Promise<VerdictRecord[]> {
  const challenges = await listChallengesLive();
  const resolved = challenges.filter((c) => c.status === "resolved");
  const verdicts = await Promise.all(resolved.map((c) => getVerdictLive(c.challengeId)));
  return verdicts
    .filter((v): v is VerdictRecord => !!v)
    .sort((a, b) => b.resolvedAt - a.resolvedAt);
}

export async function getOwnerResponseLive(challengeId: string): Promise<OwnerResponse | undefined> {
  const raw = await contract.getOwnerResponse(challengeId);
  if (!raw) return undefined;
  return parseResponse(parseJson(raw, {}));
}

// ---------- writes ----------

export async function createPersonaLive(input: {
  name: string;
  type: string;
  summary: string;
  charterUri: string;
  charterHash: string;
}): Promise<string> {
  await contract.createPersona(
    input.name,
    input.type,
    input.summary,
    input.charterUri,
    input.charterHash
  );
  // The contract returns the persona_id from the write call's return value,
  // but genlayer-js's receipt doesn't surface it directly here, so we
  // resolve it by reading back the freshly created persona (it's always the
  // most recently created one for a fresh charter).
  const all = await listPersonasLive();
  const mine = all.filter((p) => p.name === input.name && p.summary === input.summary);
  return mine[mine.length - 1]?.personaId ?? "";
}

export async function addClauseLive(input: {
  personaId: string;
  category: string;
  text: string;
  strictness: string;
  exceptionsSummary: string;
}): Promise<void> {
  await contract.addClause(
    input.personaId,
    input.category,
    input.text,
    input.strictness,
    input.exceptionsSummary
  );
}

export async function submitChallengeLive(input: {
  personaId: string;
  clauseId: string;
  disputedAction: string;
  evidenceUri: string;
  evidenceHash: string;
  contextUri: string;
  allegedSeverity: string;
  explanation: string;
}): Promise<void> {
  await contract.submitChallenge(
    input.personaId,
    input.clauseId,
    input.disputedAction,
    input.evidenceUri,
    input.evidenceHash,
    input.contextUri,
    input.allegedSeverity,
    input.explanation
  );
}

export async function submitOwnerResponseLive(input: OwnerResponse): Promise<void> {
  const summary = input.correction
    ? `${input.explanation}\n\nCorrection: ${input.correction}`
    : input.explanation;
  await contract.submitOwnerResponse(
    input.challengeId,
    input.contextUri,
    "",
    summary,
    input.claimsException
  );
}

export async function requestResolutionLive(challengeId: string): Promise<VerdictRecord> {
  await contract.requestResolution(challengeId);
  const verdict = await getVerdictLive(challengeId);
  if (!verdict) throw new Error("Consensus resolution did not return a verdict");
  return verdict;
}
