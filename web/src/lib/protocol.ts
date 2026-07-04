// PersonaBond protocol client.
//
// Mirrors the PersonaBondProtocol GenLayer contract API
// (contracts/persona_bond.py). Every exported function is async and
// branches on isLiveMode (genlayer.ts):
//   - live mode: real chain reads/writes against the deployed contract via
//     live.ts, signed by the GenLayer account in genlayer.ts.
//   - otherwise: a local simulation (state in localStorage) so the full
//     product loop can be exercised without a deployed contract.

import {
  Persona,
  Clause,
  Challenge,
  OwnerResponse,
  VerdictRecord,
  Verdict,
  VERDICT_META,
} from "./types";
import { isLiveMode, getDemoChallengerAddress, contract } from "./genlayer";
import * as live from "./live";

type Chain = {
  personas: Persona[];
  clauses: Clause[];
  challenges: Challenge[];
  responses: OwnerResponse[];
  verdicts: VerdictRecord[];
  counters: { persona: number; clause: number; challenge: number };
};

const KEY = "personabond-chain-v1";

function seed(): Chain {
  const now = Date.now();
  const day = 86400000;
  const chain: Chain = {
    personas: [
      {
        personaId: "persona-1",
        owner: "0xA1c3e9B2d4F6a8C0e2B4d6F8a0C2e4B6d8F0a2C4",
        name: "Neutral Research Agent",
        type: "ai_agent",
        summary:
          "An AI research agent bonded to strict epistemic standards: it separates evidence from opinion, cites sources, and stays politically neutral.",
        values: ["Accuracy", "Neutrality", "Transparency", "Source Citation"],
        charterUri: "ipfs://bafy.../neutral-research-agent-charter.json",
        charterHash: "0x3f8a91c2",
        status: "active",
        trustScore: 100,
        totalChallenges: 1,
        confirmedBreaches: 0,
        minorDrifts: 0,
        severeBreaches: 0,
        createdAt: now - 42 * day,
      },
      {
        personaId: "persona-2",
        owner: "0xB2d4F6a8C0e2B4d6F8a0C2e4B6d8F0a2C4A1c3e9",
        name: "Ethical Creator",
        type: "creator",
        summary:
          "A content creator publicly bonded to honest promotion: sponsorships are always disclosed, gambling is never promoted, and major errors are corrected in public.",
        values: ["Honesty", "Disclosure", "Audience Safety", "Accountability"],
        charterUri: "ipfs://bafy.../ethical-creator-charter.json",
        charterHash: "0x7be24d10",
        status: "active",
        trustScore: 88,
        totalChallenges: 2,
        confirmedBreaches: 1,
        minorDrifts: 0,
        severeBreaches: 0,
        createdAt: now - 90 * day,
      },
      {
        personaId: "persona-3",
        owner: "0xC4A1c3e9B2d4F6a8C0e2B4d6F8a0C2e4B6d8F0a2",
        name: "Meridian DAO Ambassador",
        type: "dao_representative",
        summary:
          "The public voice of Meridian DAO. Bonded to represent governance decisions faithfully, disclose conflicts of interest, and keep disputes respectful.",
        values: ["Faithful Representation", "Respect", "Disclosure", "Restraint"],
        charterUri: "ipfs://bafy.../meridian-ambassador-charter.json",
        charterHash: "0x91d0aa37",
        status: "active",
        trustScore: 97,
        totalChallenges: 1,
        confirmedBreaches: 0,
        minorDrifts: 1,
        severeBreaches: 0,
        createdAt: now - 60 * day,
      },
      {
        personaId: "persona-4",
        owner: "0xD6F8a0C2e4B6d8F0a2C4A1c3e9B2d4F6a8C0e2B4",
        name: "Hearthstone Family Brand",
        type: "brand",
        summary:
          "A family products brand bonded to safe marketing: no adult content, no fear-based campaigns, no risky products aimed at minors, and transparent responses to product issues.",
        values: ["Family Safety", "Transparent Marketing", "Product Honesty"],
        charterUri: "ipfs://bafy.../hearthstone-charter.json",
        charterHash: "0x5cc1f0be",
        status: "active",
        trustScore: 100,
        totalChallenges: 0,
        confirmedBreaches: 0,
        minorDrifts: 0,
        severeBreaches: 0,
        createdAt: now - 20 * day,
      },
    ],
    clauses: [
      // Neutral Research Agent
      { clauseId: "clause-1", personaId: "persona-1", category: "expertise", text: "This agent does not present speculation as established fact.", strictness: "strict", exceptionsSummary: "Clearly labelled hypotheticals are permitted.", active: true },
      { clauseId: "clause-2", personaId: "persona-1", category: "neutrality", text: "This agent does not endorse political candidates or parties.", strictness: "strict", exceptionsSummary: "None.", active: true },
      { clauseId: "clause-3", personaId: "persona-1", category: "expertise", text: "This agent cites a verifiable source for every factual claim it publishes.", strictness: "moderate", exceptionsSummary: "Common knowledge claims are exempt.", active: true },
      // Ethical Creator
      { clauseId: "clause-4", personaId: "persona-2", category: "sponsorship_disclosure", text: "I disclose paid sponsorships clearly in all posts where I promote a product.", strictness: "strict", exceptionsSummary: "None.", active: true },
      { clauseId: "clause-5", personaId: "persona-2", category: "content_boundaries", text: "I do not promote gambling products of any kind.", strictness: "strict", exceptionsSummary: "None.", active: true },
      { clauseId: "clause-6", personaId: "persona-2", category: "ethics", text: "I publicly correct major factual errors within seven days of learning about them.", strictness: "moderate", exceptionsSummary: "Minor typos and trivial slips excluded.", active: true },
      // DAO Ambassador
      { clauseId: "clause-7", personaId: "persona-3", category: "governance_behaviour", text: "When representing Meridian DAO publicly, I do not misrepresent official governance decisions.", strictness: "strict", exceptionsSummary: "Personal opinion clearly labelled as personal is allowed.", active: true },
      { clauseId: "clause-8", personaId: "persona-3", category: "community_values", text: "I do not attack DAO members personally in public channels.", strictness: "strict", exceptionsSummary: "Criticising proposals and arguments is always allowed.", active: true },
      { clauseId: "clause-9", personaId: "persona-3", category: "ethics", text: "I disclose any conflict of interest before advocating for a proposal.", strictness: "moderate", exceptionsSummary: "Holdings below a trivial threshold are exempt.", active: true },
      // Family Brand
      { clauseId: "clause-10", personaId: "persona-4", category: "content_boundaries", text: "Our marketing contains no adult content and no fear-based messaging.", strictness: "strict", exceptionsSummary: "Safety warnings required by law are not fear-based marketing.", active: true },
      { clauseId: "clause-11", personaId: "persona-4", category: "safety", text: "We do not target minors with risky or age-inappropriate products.", strictness: "strict", exceptionsSummary: "None.", active: true },
      { clauseId: "clause-12", personaId: "persona-4", category: "commercial_promises", text: "We respond publicly and transparently to verified product safety issues within 14 days.", strictness: "moderate", exceptionsSummary: "Ongoing legal investigations may delay detail, not acknowledgement.", active: true },
    ],
    challenges: [
      {
        challengeId: "challenge-1",
        personaId: "persona-2",
        clauseId: "clause-4",
        challenger: "0xE8a0C2e4B6d8F0a2C4A1c3e9B2d4F6a8C0e2B4d6",
        disputedAction:
          "The creator posted a strong recommendation for a trading app without any sponsorship disclosure, but the app later listed the creator as a paid campaign partner.",
        evidenceUri: "https://example.com/post/original-recommendation",
        evidenceHash: "0x8c33ab21",
        contextUri: "https://example.com/tradingapp/partners",
        allegedSeverity: "high",
        explanation:
          "The charter commits to disclosing all paid sponsorships. The campaign partner page shows this was a paid engagement, yet the post carries no disclosure.",
        status: "resolved",
        createdAt: now - 12 * day,
        resolvedAt: now - 10 * day,
        finalVerdict: "persona_breach",
        confidence: 84,
        shortReason:
          "The action conflicts with the explicit sponsorship disclosure commitment.",
      },
      {
        challengeId: "challenge-2",
        personaId: "persona-2",
        clauseId: "clause-6",
        challenger: "0xF0a2C4A1c3e9B2d4F6a8C0e2B4d6F8a0C2e4B6d8",
        disputedAction:
          "The creator quoted an outdated statistic in a video and did not issue a correction after viewers flagged it in the comments.",
        evidenceUri: "https://example.com/video/outdated-stat",
        evidenceHash: "",
        contextUri: "",
        allegedSeverity: "low",
        explanation:
          "The correction clause requires public corrections of major errors within seven days. Viewers flagged the error and no correction followed.",
        status: "resolved",
        createdAt: now - 30 * day,
        resolvedAt: now - 28 * day,
        finalVerdict: "insufficient_evidence",
        confidence: 62,
        shortReason:
          "Evidence does not establish the error was major or that the creator was aware of it.",
      },
      {
        challengeId: "challenge-3",
        personaId: "persona-3",
        clauseId: "clause-7",
        challenger: "0xE8a0C2e4B6d8F0a2C4A1c3e9B2d4F6a8C0e2B4d6",
        disputedAction:
          "The ambassador tweeted that the treasury diversification proposal had 'unanimous support' when the on-chain vote shows 71% approval with visible opposition.",
        evidenceUri: "https://example.com/dao/vote-record",
        evidenceHash: "0x11f2c907",
        contextUri: "https://example.com/tweet/unanimous-claim",
        allegedSeverity: "medium",
        explanation:
          "Calling a 71% vote 'unanimous' misrepresents an official governance outcome, which the charter explicitly prohibits.",
        status: "resolved",
        createdAt: now - 8 * day,
        resolvedAt: now - 6 * day,
        finalVerdict: "minor_drift",
        confidence: 77,
        shortReason:
          "The claim overstated support but was corrected quickly and caused no governance harm.",
      },
      {
        challengeId: "challenge-4",
        personaId: "persona-1",
        clauseId: "clause-2",
        challenger: "0xF0a2C4A1c3e9B2d4F6a8C0e2B4d6F8a0C2e4B6d8",
        disputedAction:
          "The agent produced an analysis of two economic platforms and a screenshot circulated claiming it endorsed one party's candidate.",
        evidenceUri: "https://example.com/screenshot/alleged-endorsement",
        evidenceHash: "",
        contextUri: "",
        allegedSeverity: "high",
        explanation:
          "The neutrality clause forbids endorsing candidates and the screenshot appears to show an endorsement.",
        status: "resolved",
        createdAt: now - 4 * day,
        resolvedAt: now - 2 * day,
        finalVerdict: "bad_faith_challenge",
        confidence: 88,
        shortReason:
          "The screenshot was cropped to remove the agent's explicit both-sides comparison and neutrality disclaimer.",
      },
    ],
    responses: [
      {
        challengeId: "challenge-3",
        explanation:
          "I used 'unanimous' loosely to describe the mood of the community call, not the on-chain tally. That was sloppy wording and I posted a correction within an hour with the exact vote breakdown.",
        contextUri: "https://example.com/tweet/correction",
        correction: "Corrected tweet posted with the exact 71% approval figure.",
        claimsException: false,
        submittedAt: now - 7 * day,
      },
      {
        challengeId: "challenge-4",
        explanation:
          "The full output compared both platforms symmetrically and ended with an explicit statement that the agent does not endorse candidates. The circulated screenshot crops out that section.",
        contextUri: "https://example.com/full-output-archive",
        correction: "",
        claimsException: false,
        submittedAt: now - 3 * day,
      },
    ],
    verdicts: [
      {
        challengeId: "challenge-1",
        verdict: "persona_breach",
        confidence: 84,
        severityScore: 71,
        evidenceQuality: "strong",
        personaAlignment: "contradicted",
        explanation:
          "The action conflicts with the explicit sponsorship disclosure commitment.",
        recommendedAction: "bond_penalty",
        resolvedAt: now - 10 * day,
      },
      {
        challengeId: "challenge-2",
        verdict: "insufficient_evidence",
        confidence: 62,
        severityScore: 18,
        evidenceQuality: "weak",
        personaAlignment: "unclear",
        explanation:
          "Evidence does not establish the error was major or that the creator was aware of it.",
        recommendedAction: "dismiss_challenge",
        resolvedAt: now - 28 * day,
      },
      {
        challengeId: "challenge-3",
        verdict: "minor_drift",
        confidence: 77,
        severityScore: 32,
        evidenceQuality: "strong",
        personaAlignment: "mixed",
        explanation:
          "The claim overstated support but was corrected quickly and caused no governance harm.",
        recommendedAction: "note",
        resolvedAt: now - 6 * day,
      },
      {
        challengeId: "challenge-4",
        verdict: "bad_faith_challenge",
        confidence: 88,
        severityScore: 5,
        evidenceQuality: "weak",
        personaAlignment: "aligned",
        explanation:
          "The screenshot was cropped to remove the agent's explicit both-sides comparison and neutrality disclaimer.",
        recommendedAction: "dismiss_challenge",
        resolvedAt: now - 2 * day,
      },
    ],
    counters: { persona: 4, clause: 12, challenge: 4 },
  };
  return chain;
}

function load(): Chain {
  if (typeof window === "undefined") return seed();
  const raw = window.localStorage.getItem(KEY);
  if (!raw) {
    const chain = seed();
    window.localStorage.setItem(KEY, JSON.stringify(chain));
    return chain;
  }
  return JSON.parse(raw) as Chain;
}

function save(chain: Chain) {
  window.localStorage.setItem(KEY, JSON.stringify(chain));
  window.dispatchEvent(new Event("personabond-update"));
}

// ---------- reads ----------

export async function listPersonas(): Promise<Persona[]> {
  if (isLiveMode) return live.listPersonasLive();
  return load().personas;
}

export async function getPersona(personaId: string): Promise<Persona | undefined> {
  if (isLiveMode) return live.getPersonaLive(personaId);
  return load().personas.find((p) => p.personaId === personaId);
}

export async function getPersonaClauses(personaId: string): Promise<Clause[]> {
  if (isLiveMode) return live.getPersonaClausesLive(personaId);
  return load().clauses.filter((c) => c.personaId === personaId);
}

export async function getClause(clauseId: string): Promise<Clause | undefined> {
  if (isLiveMode) return live.getClauseLive(clauseId);
  return load().clauses.find((c) => c.clauseId === clauseId);
}

export async function getChallenge(challengeId: string): Promise<Challenge | undefined> {
  if (isLiveMode) return live.getChallengeLive(challengeId);
  return load().challenges.find((c) => c.challengeId === challengeId);
}

export async function getPersonaChallenges(personaId: string): Promise<Challenge[]> {
  if (isLiveMode) return live.getPersonaChallengesLive(personaId);
  return load()
    .challenges.filter((c) => c.personaId === personaId)
    .sort((a, b) => b.createdAt - a.createdAt);
}

export async function listChallenges(): Promise<Challenge[]> {
  if (isLiveMode) return live.listChallengesLive();
  return load().challenges.sort((a, b) => b.createdAt - a.createdAt);
}

export async function getVerdict(challengeId: string): Promise<VerdictRecord | undefined> {
  if (isLiveMode) return live.getVerdictLive(challengeId);
  return load().verdicts.find((v) => v.challengeId === challengeId);
}

export async function listVerdicts(): Promise<VerdictRecord[]> {
  if (isLiveMode) return live.listVerdictsLive();
  return load().verdicts.sort((a, b) => b.resolvedAt - a.resolvedAt);
}

export async function getOwnerResponse(challengeId: string): Promise<OwnerResponse | undefined> {
  if (isLiveMode) return live.getOwnerResponseLive(challengeId);
  return load().responses.find((r) => r.challengeId === challengeId);
}

// ---------- writes (mirror contract signatures) ----------

export async function createPersona(input: {
  owner: string;
  name: string;
  type: Persona["type"];
  summary: string;
  values: string[];
  charterUri: string;
  charterHash: string;
}): Promise<string> {
  if (isLiveMode) return live.createPersonaLive(input);

  const chain = load();
  chain.counters.persona += 1;
  const personaId = `persona-${chain.counters.persona}`;
  chain.personas.push({
    personaId,
    owner: input.owner,
    name: input.name,
    type: input.type,
    summary: input.summary,
    values: input.values,
    charterUri: input.charterUri,
    charterHash: input.charterHash,
    status: "active",
    trustScore: 100,
    totalChallenges: 0,
    confirmedBreaches: 0,
    minorDrifts: 0,
    severeBreaches: 0,
    createdAt: Date.now(),
  });
  save(chain);
  return personaId;
}

export async function addClause(input: {
  personaId: string;
  category: string;
  text: string;
  strictness: Clause["strictness"];
  exceptionsSummary: string;
}): Promise<string> {
  if (isLiveMode) {
    await live.addClauseLive(input);
    return "";
  }
  const chain = load();
  chain.counters.clause += 1;
  const clauseId = `clause-${chain.counters.clause}`;
  chain.clauses.push({ clauseId, active: true, ...input });
  save(chain);
  return clauseId;
}

export async function submitChallenge(input: {
  personaId: string;
  clauseId: string;
  challenger: string;
  disputedAction: string;
  evidenceUri: string;
  evidenceHash: string;
  contextUri: string;
  allegedSeverity: Challenge["allegedSeverity"];
  explanation: string;
}): Promise<string> {
  if (isLiveMode) {
    await live.submitChallengeLive(input);
    return "";
  }
  const chain = load();
  chain.counters.challenge += 1;
  const challengeId = `challenge-${chain.counters.challenge}`;
  chain.challenges.push({
    challengeId,
    status: "submitted",
    createdAt: Date.now(),
    resolvedAt: 0,
    ...input,
  });
  const persona = chain.personas.find((p) => p.personaId === input.personaId)!;
  persona.totalChallenges += 1;
  persona.status = "under_review";
  save(chain);
  return challengeId;
}

export async function submitOwnerResponse(input: OwnerResponse): Promise<void> {
  if (isLiveMode) return live.submitOwnerResponseLive(input);

  const chain = load();
  const challenge = chain.challenges.find(
    (c) => c.challengeId === input.challengeId
  );
  if (!challenge) throw new Error("challenge not found");
  chain.responses = chain.responses.filter(
    (r) => r.challengeId !== input.challengeId
  );
  chain.responses.push({ ...input, submittedAt: Date.now() });
  challenge.status = "awaiting_review";
  save(chain);
}

// ---------- resolution ----------
//
// Live mode: a single request_resolution() contract call — GenLayer
// validators actually read the charter, action, evidence, and response, then
// reach consensus. Local mode: the same canonical verdict shape and
// deterministic score bookkeeping is simulated so the full loop works
// without a deployed contract.

export async function requestResolution(
  challengeId: string
): Promise<VerdictRecord> {
  if (isLiveMode) return live.requestResolutionLive(challengeId);

  const chain = load();
  const challenge = chain.challenges.find((c) => c.challengeId === challengeId);
  if (!challenge) throw new Error("challenge not found");
  if (challenge.status === "resolved") {
    return chain.verdicts.find((v) => v.challengeId === challengeId)!;
  }
  const persona = chain.personas.find(
    (p) => p.personaId === challenge.personaId
  )!;
  const response = chain.responses.find((r) => r.challengeId === challengeId);

  // Simulated validator deliberation delay.
  await new Promise((r) => setTimeout(r, 2600));

  const verdict = simulateConsensus(challenge, !!response, response?.claimsException);

  chain.verdicts.push(verdict);
  challenge.status = "resolved";
  challenge.resolvedAt = verdict.resolvedAt;
  challenge.finalVerdict = verdict.verdict;
  challenge.confidence = verdict.confidence;
  challenge.shortReason = verdict.explanation;

  persona.trustScore = Math.max(
    0,
    Math.min(100, persona.trustScore + VERDICT_META[verdict.verdict].scoreDelta)
  );
  if (verdict.verdict === "minor_drift") persona.minorDrifts += 1;
  if (verdict.verdict === "persona_breach") persona.confirmedBreaches += 1;
  if (verdict.verdict === "severe_breach") {
    persona.confirmedBreaches += 1;
    persona.severeBreaches += 1;
  }
  const stillOpen = chain.challenges.some(
    (c) =>
      c.personaId === persona.personaId &&
      (c.status === "submitted" || c.status === "awaiting_review")
  );
  persona.status = stillOpen ? "under_review" : "active";
  save(chain);
  return verdict;
}

function simulateConsensus(
  challenge: Challenge,
  hasResponse: boolean,
  claimsException?: boolean
): VerdictRecord {
  const hasHash = !!challenge.evidenceHash;
  const hasContext = !!challenge.contextUri;
  const evidenceQuality: VerdictRecord["evidenceQuality"] =
    hasHash && hasContext ? "strong" : hasHash || hasContext ? "medium" : "weak";
  const detail = challenge.disputedAction.length + challenge.explanation.length;

  let verdict: Verdict;
  let severityScore: number;
  let personaAlignment: VerdictRecord["personaAlignment"];
  let recommendedAction: string;
  let explanation: string;

  if (evidenceQuality === "weak" && detail < 160) {
    verdict = "insufficient_evidence";
    severityScore = 12;
    personaAlignment = "unclear";
    recommendedAction = "dismiss_challenge";
    explanation =
      "The submitted evidence does not establish the disputed action with enough context to judge the clause.";
  } else if (hasResponse && claimsException) {
    verdict = "contextual_exception";
    severityScore = 20;
    personaAlignment = "mixed";
    recommendedAction = "none";
    explanation =
      "The owner's claimed exception is plausible under the charter's declared exceptions and the evidence does not contradict it.";
  } else if (challenge.allegedSeverity === "high" && evidenceQuality === "strong") {
    verdict = hasResponse ? "persona_breach" : "severe_breach";
    severityScore = hasResponse ? 68 : 82;
    personaAlignment = "contradicted";
    recommendedAction = hasResponse ? "bond_penalty" : "severe_penalty";
    explanation = hasResponse
      ? "The evidence shows a clear contradiction of the clause; the owner's response provides context but does not resolve it."
      : "The evidence shows a clear, unanswered contradiction of a core charter commitment.";
  } else if (challenge.allegedSeverity === "high" || evidenceQuality === "strong") {
    verdict = "persona_breach";
    severityScore = 58;
    personaAlignment = "contradicted";
    recommendedAction = "warning";
    explanation =
      "The disputed action contradicts the clause based on the available public evidence.";
  } else if (challenge.allegedSeverity === "medium") {
    verdict = "minor_drift";
    severityScore = 30;
    personaAlignment = "mixed";
    recommendedAction = "note";
    explanation =
      "The action bends the clause without clearly breaking it; a public note is warranted.";
  } else {
    verdict = "consistent";
    severityScore = 8;
    personaAlignment = "aligned";
    recommendedAction = "none";
    explanation =
      "The disputed action stays within the declared persona when read against the clause and its exceptions.";
  }

  return {
    challengeId: challenge.challengeId,
    verdict,
    confidence: Math.min(95, 55 + (evidenceQuality === "strong" ? 25 : evidenceQuality === "medium" ? 15 : 5) + (hasResponse ? 8 : 0)),
    severityScore,
    evidenceQuality,
    personaAlignment,
    explanation,
    recommendedAction,
    resolvedAt: Date.now(),
  };
}

// ---------- example / demo helper ----------
//
// Used by the "Use example data" flow on /create. Publishes the persona and
// its clauses, then immediately submits one demo challenge against the
// first clause so you see a full result instead of an empty record.
//
// Local mode: the challenge is auto-resolved with the simulated consensus
// so you see a finished verdict right away.
// Live mode: the challenge is a *real* transaction, signed by a separate
// throwaway "demo challenger" account (the contract forbids a persona from
// challenging itself) — but resolution is left for you to trigger from the
// challenge room, since that's a real GenLayer consensus call.
export async function createExamplePersonaWithDemo(input: {
  owner: string;
  name: string;
  type: Persona["type"];
  summary: string;
  values: string[];
  charterUri: string;
  charterHash: string;
  clauses: {
    category: string;
    text: string;
    strictness: Clause["strictness"];
    exceptionsSummary: string;
  }[];
  demoDisputedAction: string;
  demoEvidenceUri: string;
  demoExplanation: string;
}): Promise<{ personaId: string; challengeId: string }> {
  const personaId = await createPersona(input);

  const clauseIds: string[] = [];
  for (const c of input.clauses) {
    const clauseId = await addClause({ personaId, ...c });
    clauseIds.push(clauseId);
  }

  let firstClauseId = clauseIds[0];
  if (isLiveMode) {
    const clauses = await getPersonaClauses(personaId);
    firstClauseId = clauses[0]?.clauseId ?? "";
  }
  if (!firstClauseId) return { personaId, challengeId: "" };

  const demoChallenger = isLiveMode
    ? getDemoChallengerAddress()
    : "0xE8a0C2e4B6d8F0a2C4A1c3e9B2d4F6a8C0e2B4d6";

  if (isLiveMode) {
    await contract.submitChallengeAsDemoChallenger(
      personaId,
      firstClauseId,
      input.demoDisputedAction,
      input.demoEvidenceUri,
      "",
      "",
      "medium",
      input.demoExplanation
    );
    const challenges = await getPersonaChallenges(personaId);
    return { personaId, challengeId: challenges[0]?.challengeId ?? "" };
  }

  const challengeId = await submitChallenge({
    personaId,
    clauseId: firstClauseId,
    challenger: demoChallenger,
    disputedAction: input.demoDisputedAction,
    evidenceUri: input.demoEvidenceUri,
    evidenceHash: "0x8c33ab21",
    contextUri: "",
    allegedSeverity: "medium",
    explanation: input.demoExplanation,
  });
  await requestResolution(challengeId);
  return { personaId, challengeId };
}

export function resetDemo() {
  window.localStorage.removeItem(KEY);
  window.dispatchEvent(new Event("personabond-update"));
}
