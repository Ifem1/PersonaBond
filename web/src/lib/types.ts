export type PersonaType =
  | "creator"
  | "brand"
  | "dao_representative"
  | "ai_agent"
  | "community_leader"
  | "protocol_ambassador"
  | "public_figure"
  | "other";

export type PersonaStatus =
  | "active"
  | "paused"
  | "retired"
  | "under_review"
  | "slashed"
  | "archived";

export type ChallengeStatus =
  | "submitted"
  | "awaiting_review"
  | "resolved"
  | "appealed"
  | "dismissed"
  | "expired";

export type Verdict =
  | "consistent"
  | "minor_drift"
  | "contextual_exception"
  | "persona_breach"
  | "severe_breach"
  | "insufficient_evidence"
  | "bad_faith_challenge";

export type Persona = {
  personaId: string;
  owner: string;
  name: string;
  type: PersonaType;
  summary: string;
  values: string[];
  charterUri: string;
  charterHash: string;
  status: PersonaStatus;
  trustScore: number;
  totalChallenges: number;
  confirmedBreaches: number;
  minorDrifts: number;
  severeBreaches: number;
  createdAt: number;
};

export type Clause = {
  clauseId: string;
  personaId: string;
  category: string;
  text: string;
  strictness: "strict" | "moderate" | "flexible";
  exceptionsSummary: string;
  active: boolean;
};

export type Challenge = {
  challengeId: string;
  personaId: string;
  clauseId: string;
  challenger: string;
  disputedAction: string;
  evidenceUri: string;
  evidenceHash: string;
  contextUri: string;
  allegedSeverity: "low" | "medium" | "high";
  explanation: string;
  status: ChallengeStatus;
  createdAt: number;
  resolvedAt: number;
  finalVerdict?: Verdict;
  confidence?: number;
  shortReason?: string;
};

export type OwnerResponse = {
  challengeId: string;
  explanation: string;
  contextUri: string;
  correction: string;
  claimsException: boolean;
  submittedAt: number;
};

export type VerdictRecord = {
  challengeId: string;
  verdict: Verdict;
  confidence: number;
  severityScore: number;
  evidenceQuality: "weak" | "medium" | "strong";
  personaAlignment: "aligned" | "mixed" | "contradicted" | "unclear";
  explanation: string;
  recommendedAction: string;
  resolvedAt: number;
};

export const PERSONA_TYPE_LABELS: Record<PersonaType, string> = {
  creator: "Creator",
  brand: "Brand",
  dao_representative: "DAO Representative",
  ai_agent: "AI Agent",
  community_leader: "Community Leader",
  protocol_ambassador: "Protocol Ambassador",
  public_figure: "Public Figure",
  other: "Other",
};

export const CLAUSE_CATEGORIES = [
  "ethics",
  "sponsorship_disclosure",
  "tone",
  "safety",
  "neutrality",
  "expertise",
  "community_values",
  "commercial_promises",
  "content_boundaries",
  "governance_behaviour",
  "other",
] as const;

export const VERDICT_META: Record<
  Verdict,
  { label: string; color: string; scoreDelta: number }
> = {
  consistent: { label: "Consistent", color: "exception", scoreDelta: 0 },
  minor_drift: { label: "Minor Drift", color: "gold", scoreDelta: -3 },
  contextual_exception: { label: "Contextual Exception", color: "cyan", scoreDelta: 0 },
  persona_breach: { label: "Persona Breach", color: "breach", scoreDelta: -12 },
  severe_breach: { label: "Severe Breach", color: "breach", scoreDelta: -25 },
  insufficient_evidence: { label: "Insufficient Evidence", color: "slate", scoreDelta: 0 },
  bad_faith_challenge: { label: "Bad-Faith Challenge", color: "violet", scoreDelta: 0 },
};

export function trustLabel(score: number): string {
  if (score >= 90) return "Strong Consistency";
  if (score >= 75) return "Mostly Consistent";
  if (score >= 60) return "Mixed Record";
  if (score >= 40) return "Unstable Persona";
  return "Broken Trust";
}

export function shortAddress(addr: string): string {
  if (!addr) return "—";
  return addr.length > 12 ? `${addr.slice(0, 6)}…${addr.slice(-4)}` : addr;
}
