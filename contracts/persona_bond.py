# v0.2.18
# { "Depends": "py-genlayer:1jb45aa8ynh2a9c9xn3b7qqh8sm5q93hwfp7jqmwsfhh8jpz09h6" }

from genlayer import *

import json
import typing


class PersonaBondProtocol(gl.Contract):
    """
    PersonaBondProtocol

    A GenLayer-native public consistency accountability contract.

    Persona owners publish a persona charter (values, behavioural
    commitments, prohibited actions, allowed exceptions). Challengers submit
    evidence that a specific public action violated a specific clause.
    GenLayer validators interpret the charter, the disputed action, the
    evidence, and the owner's response, then reach consensus on a canonical
    verdict. The contract deterministically stores the verdict and updates
    the persona's trust score.

    What belongs on-chain:
    - persona records and clause records
    - challenge records and owner responses
    - consensus verdicts
    - trust score bookkeeping
    - audit-friendly indexes

    What stays off-chain:
    - full charter documents, long evidence artifacts, screenshots,
      transcripts. Store those externally and put URIs/hashes here.
    """

    owner: str
    paused: bool

    persona_counter: u256
    clause_counter: u256
    challenge_counter: u256

    personas: TreeMap[str, str]
    clauses: TreeMap[str, str]
    persona_clause_index: TreeMap[str, str]
    challenges: TreeMap[str, str]
    persona_challenge_index: TreeMap[str, str]
    responses: TreeMap[str, str]
    verdicts: TreeMap[str, str]
    persona_index: TreeMap[str, str]

    PERSONA_TYPES: typing.ClassVar[list] = [
        "creator",
        "brand",
        "dao_representative",
        "ai_agent",
        "community_leader",
        "protocol_ambassador",
        "public_figure",
        "other",
    ]

    CLAUSE_CATEGORIES: typing.ClassVar[list] = [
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
    ]

    VERDICTS: typing.ClassVar[list] = [
        "consistent",
        "minor_drift",
        "contextual_exception",
        "persona_breach",
        "severe_breach",
        "insufficient_evidence",
        "bad_faith_challenge",
    ]

    SCORE_DELTAS: typing.ClassVar[dict] = {
        "consistent": 0,
        "contextual_exception": 0,
        "minor_drift": -3,
        "persona_breach": -12,
        "severe_breach": -25,
        "insufficient_evidence": 0,
        "bad_faith_challenge": 0,
    }

    def __init__(self) -> None:
        self.owner = gl.message.sender_address.as_hex
        self.paused = False

        self.persona_counter = u256(0)
        self.clause_counter = u256(0)
        self.challenge_counter = u256(0)

        self.personas = TreeMap()
        self.clauses = TreeMap()
        self.persona_clause_index = TreeMap()
        self.challenges = TreeMap()
        self.persona_challenge_index = TreeMap()
        self.responses = TreeMap()
        self.verdicts = TreeMap()
        self.persona_index = TreeMap()

    # ------------------------------------------------------------------
    # Internal helpers
    # ------------------------------------------------------------------

    def _sender(self) -> str:
        return gl.message.sender_address.as_hex.lower()

    def _json(self, value: typing.Any) -> str:
        return json.dumps(value, sort_keys=True)

    def _load(self, raw: str) -> typing.Any:
        if raw is None or raw == "":
            return {}
        return json.loads(raw)

    def _require_not_paused(self) -> None:
        if self.paused:
            raise gl.vm.UserError("Contract is paused")

    def _require_owner(self) -> None:
        if self._sender() != self.owner.lower():
            raise gl.vm.UserError("Only contract owner")

    def _require_non_empty(self, value: str, field_name: str) -> None:
        if value is None or len(value.strip()) == 0:
            raise gl.vm.UserError(field_name + " is required")

    def _limit(self, value: typing.Any, max_len: int) -> str:
        text = str(value)
        if len(text) > max_len:
            return text[:max_len]
        return text

    def _to_int(self, value: typing.Any, fallback: int) -> int:
        try:
            return int(value)
        except Exception:
            return fallback

    def _bounded_score(self, value: typing.Any, fallback: int) -> int:
        score = self._to_int(value, fallback)
        if score < 0:
            return 0
        if score > 100:
            return 100
        return score

    def _append(self, existing: str, item: str) -> str:
        if existing is None or existing == "":
            return item
        return existing + "|" + item

    def _require_persona_exists(self, persona_id: str) -> typing.Any:
        raw = self.personas.get(persona_id, "")
        if raw == "":
            raise gl.vm.UserError("Persona not found")
        return self._load(raw)

    def _require_clause_exists(self, clause_id: str) -> typing.Any:
        raw = self.clauses.get(clause_id, "")
        if raw == "":
            raise gl.vm.UserError("Clause not found")
        return self._load(raw)

    def _require_challenge_exists(self, challenge_id: str) -> typing.Any:
        raw = self.challenges.get(challenge_id, "")
        if raw == "":
            raise gl.vm.UserError("Challenge not found")
        return self._load(raw)

    def _normalise_verdict(self, value: typing.Any) -> str:
        verdict = str(value).strip().lower()
        if verdict in self.VERDICTS:
            return verdict
        return "insufficient_evidence"

    def _normalise_evidence_quality(self, value: typing.Any) -> str:
        quality = str(value).strip().lower()
        if quality in ["weak", "medium", "strong"]:
            return quality
        return "weak"

    def _normalise_alignment(self, value: typing.Any) -> str:
        alignment = str(value).strip().lower()
        if alignment in ["aligned", "mixed", "contradicted", "unclear"]:
            return alignment
        return "unclear"

    def _normalise_action(self, value: typing.Any) -> str:
        action = str(value).strip().lower()
        allowed = [
            "none",
            "note",
            "warning",
            "public_correction",
            "bond_penalty",
            "severe_penalty",
            "dismiss_challenge",
        ]
        if action in allowed:
            return action
        return "none"

    def _assert_no_predecided_verdict(self, text: str) -> None:
        lower = text.lower()
        forbidden = [
            '"verdict"',
            "'verdict'",
            "verdict:",
            '"persona_breach"',
            '"severe_breach"',
            '"confidence"',
            "confidence:",
            '"severity_score"',
            "severity_score:",
        ]
        for item in forbidden:
            if item in lower:
                raise gl.vm.UserError(
                    "Caller input contains pre-decided verdict language: " + item
                )

    def _normalise_ai_verdict(self, raw: typing.Any) -> typing.Any:
        if isinstance(raw, str):
            cleaned = raw.replace("```json", "").replace("```", "").strip()
            parsed = json.loads(cleaned)
        else:
            parsed = raw

        return {
            "verdict": self._normalise_verdict(parsed.get("verdict", "insufficient_evidence")),
            "confidence": self._bounded_score(parsed.get("confidence", 50), 50),
            "severity_score": self._bounded_score(parsed.get("severity_score", 0), 0),
            "evidence_quality": self._normalise_evidence_quality(parsed.get("evidence_quality", "weak")),
            "persona_alignment": self._normalise_alignment(parsed.get("persona_alignment", "unclear")),
            "recommended_action": self._normalise_action(parsed.get("recommended_action", "none")),
            "short_reason": self._limit(parsed.get("short_reason", ""), 400),
        }

    # ------------------------------------------------------------------
    # Owner and contract status
    # ------------------------------------------------------------------

    @gl.public.view
    def get_owner(self) -> str:
        return self.owner

    @gl.public.view
    def is_paused(self) -> bool:
        return self.paused

    @gl.public.write
    def pause(self) -> None:
        self._require_owner()
        self.paused = True

    @gl.public.write
    def unpause(self) -> None:
        self._require_owner()
        self.paused = False

    # ------------------------------------------------------------------
    # Persona management
    # ------------------------------------------------------------------

    @gl.public.write
    def create_persona(
        self,
        persona_name: str,
        persona_type: str,
        summary: str,
        charter_uri: str,
        charter_hash: str,
        created_at: str,
    ) -> str:
        self._require_not_paused()
        self._require_non_empty(persona_name, "persona_name")
        self._require_non_empty(summary, "summary")
        if persona_type not in self.PERSONA_TYPES:
            raise gl.vm.UserError("Invalid persona_type")
        if len(summary.strip()) < 20:
            raise gl.vm.UserError("summary must be at least 20 characters")

        self.persona_counter = self.persona_counter + u256(1)
        persona_id = "persona-" + str(self.persona_counter)

        record = {
            "persona_id": persona_id,
            "owner": self._sender(),
            "persona_name": self._limit(persona_name.strip(), 180),
            "persona_type": persona_type,
            "summary": self._limit(summary.strip(), 1400),
            "charter_uri": self._limit(charter_uri, 400),
            "charter_hash": self._limit(charter_hash, 130),
            "status": "active",
            "created_at": created_at,
            "updated_at": created_at,
            "trust_score": 100,
            "total_challenges": 0,
            "confirmed_breaches": 0,
            "minor_drifts": 0,
            "severe_breaches": 0,
        }
        self.personas[persona_id] = self._json(record)
        self.persona_index["all"] = self._append(
            self.persona_index.get("all", ""), persona_id
        )
        return persona_id

    @gl.public.write
    def add_clause(
        self,
        persona_id: str,
        category: str,
        text: str,
        strictness: str,
        exceptions_summary: str,
    ) -> str:
        self._require_not_paused()
        persona = self._require_persona_exists(persona_id)
        if persona.get("owner", "") != self._sender():
            raise gl.vm.UserError("Only the persona owner can add clauses")
        if category not in self.CLAUSE_CATEGORIES:
            raise gl.vm.UserError("Invalid clause category")
        if strictness not in ["strict", "moderate", "flexible"]:
            raise gl.vm.UserError("strictness must be strict, moderate, or flexible")
        if len(text.strip()) < 15:
            raise gl.vm.UserError("Clause text must be a specific, judgeable commitment")

        self.clause_counter = self.clause_counter + u256(1)
        clause_id = "clause-" + str(self.clause_counter)

        record = {
            "clause_id": clause_id,
            "persona_id": persona_id,
            "category": category,
            "text": self._limit(text.strip(), 800),
            "strictness": strictness,
            "exceptions_summary": self._limit(exceptions_summary.strip(), 600),
            "active": True,
        }
        self.clauses[clause_id] = self._json(record)
        self.persona_clause_index[persona_id] = self._append(
            self.persona_clause_index.get(persona_id, ""), clause_id
        )
        return clause_id

    @gl.public.write
    def update_charter(
        self,
        persona_id: str,
        charter_uri: str,
        charter_hash: str,
        updated_at: str,
    ) -> None:
        self._require_not_paused()
        persona = self._require_persona_exists(persona_id)
        if persona.get("owner", "") != self._sender():
            raise gl.vm.UserError("Only the persona owner can update the charter")
        persona["charter_uri"] = self._limit(charter_uri, 400)
        persona["charter_hash"] = self._limit(charter_hash, 130)
        persona["updated_at"] = updated_at
        self.personas[persona_id] = self._json(persona)

    # ------------------------------------------------------------------
    # Challenge flow
    # ------------------------------------------------------------------

    @gl.public.write
    def submit_challenge(
        self,
        persona_id: str,
        clause_id: str,
        disputed_action: str,
        evidence_uri: str,
        evidence_hash: str,
        context_uri: str,
        alleged_severity: str,
        explanation: str,
        created_at: str,
    ) -> str:
        self._require_not_paused()
        persona = self._require_persona_exists(persona_id)
        clause = self._require_clause_exists(clause_id)

        if clause.get("persona_id", "") != persona_id:
            raise gl.vm.UserError("Clause does not belong to this persona")
        if not clause.get("active", False):
            raise gl.vm.UserError("Clause is not active")
        if persona.get("owner", "") == self._sender():
            raise gl.vm.UserError("Persona owners cannot challenge their own persona")
        if alleged_severity not in ["low", "medium", "high"]:
            raise gl.vm.UserError("alleged_severity must be low, medium, or high")
        if len(disputed_action.strip()) < 30:
            raise gl.vm.UserError(
                "disputed_action must describe a specific public action (min 30 chars)"
            )
        if len(explanation.strip()) < 60:
            raise gl.vm.UserError("explanation must be at least 60 characters")
        self._require_non_empty(evidence_uri, "evidence_uri")
        self._assert_no_predecided_verdict(disputed_action + " " + explanation)

        self.challenge_counter = self.challenge_counter + u256(1)
        challenge_id = "challenge-" + str(self.challenge_counter)

        record = {
            "challenge_id": challenge_id,
            "persona_id": persona_id,
            "clause_id": clause_id,
            "challenger": self._sender(),
            "disputed_action": self._limit(disputed_action.strip(), 1600),
            "evidence_uri": self._limit(evidence_uri.strip(), 400),
            "evidence_hash": self._limit(evidence_hash.strip(), 130),
            "context_uri": self._limit(context_uri.strip(), 400),
            "alleged_severity": alleged_severity,
            "explanation": self._limit(explanation.strip(), 1600),
            "status": "submitted",
            "created_at": created_at,
            "resolved_at": "",
            "final_verdict": "",
            "confidence": 0,
            "short_reason": "",
        }
        self.challenges[challenge_id] = self._json(record)
        self.persona_challenge_index[persona_id] = self._append(
            self.persona_challenge_index.get(persona_id, ""), challenge_id
        )

        persona["total_challenges"] = self._to_int(persona.get("total_challenges", 0), 0) + 1
        persona["status"] = "under_review"
        self.personas[persona_id] = self._json(persona)
        return challenge_id

    @gl.public.write
    def submit_owner_response(
        self,
        challenge_id: str,
        response_uri: str,
        response_hash: str,
        response_summary: str,
        claims_exception: bool,
        submitted_at: str,
    ) -> None:
        self._require_not_paused()
        challenge = self._require_challenge_exists(challenge_id)
        persona = self._require_persona_exists(challenge.get("persona_id", ""))
        if persona.get("owner", "") != self._sender():
            raise gl.vm.UserError("Only the persona owner can respond")
        if challenge.get("status", "") not in ["submitted", "awaiting_review"]:
            raise gl.vm.UserError("Challenge is no longer open for responses")
        self._require_non_empty(response_summary, "response_summary")

        self.responses[challenge_id] = self._json(
            {
                "challenge_id": challenge_id,
                "response_uri": self._limit(response_uri.strip(), 400),
                "response_hash": self._limit(response_hash.strip(), 130),
                "response_summary": self._limit(response_summary.strip(), 1600),
                "claims_exception": bool(claims_exception),
                "submitted_at": submitted_at,
            }
        )
        challenge["status"] = "awaiting_review"
        self.challenges[challenge_id] = self._json(challenge)

    # ------------------------------------------------------------------
    # Consensus resolution
    # ------------------------------------------------------------------

    @gl.public.write
    def request_resolution(self, challenge_id: str, resolved_at: str) -> str:
        self._require_not_paused()
        challenge = self._require_challenge_exists(challenge_id)
        if challenge.get("status", "") not in ["submitted", "awaiting_review"]:
            raise gl.vm.UserError("Challenge already resolved or closed")

        persona = self._require_persona_exists(challenge.get("persona_id", ""))
        clause = self._require_clause_exists(challenge.get("clause_id", ""))
        response = self._load(self.responses.get(challenge_id, ""))

        # Deterministic context string (identical on all validator nodes).
        context = (
            "PERSONA: " + self._json(
                {
                    "persona_name": persona.get("persona_name", ""),
                    "persona_type": persona.get("persona_type", ""),
                    "summary": persona.get("summary", ""),
                }
            )
            + "\nCLAUSE: " + self._json(
                {
                    "category": clause.get("category", ""),
                    "strictness": clause.get("strictness", ""),
                    "text": clause.get("text", ""),
                    "exceptions_summary": clause.get("exceptions_summary", ""),
                }
            )
            + "\nCHALLENGE: " + self._json(
                {
                    "disputed_action": challenge.get("disputed_action", ""),
                    "evidence_uri": challenge.get("evidence_uri", ""),
                    "context_uri": challenge.get("context_uri", ""),
                    "alleged_severity": challenge.get("alleged_severity", ""),
                    "explanation": challenge.get("explanation", ""),
                }
            )
            + "\nOWNER_RESPONSE: " + self._json(
                {
                    "response_summary": response.get("response_summary", "No response was submitted."),
                    "claims_exception": response.get("claims_exception", False),
                    "response_uri": response.get("response_uri", ""),
                }
            )
        )

        # non_comparative: leader generates the verdict, validators judge
        # whether it is a reasonable reading of the packet.
        consensus_json = gl.eq_principle.prompt_non_comparative(
            lambda: context,
            task=(
                "You are evaluating a PersonaBond consistency challenge. "
                "Determine whether the disputed action violates the persona "
                "owner's previously declared persona charter clause.\n\n"
                "Review the persona summary, the charter clause, the disputed "
                "action, the challenger's evidence, the owner's response if "
                "provided, and any allowed exceptions declared in the charter.\n\n"
                "Do not punish normal growth, harmless nuance, jokes, changed "
                "opinions, or justified exceptions unless they clearly "
                "contradict the stated persona.\n\n"
                "Return ONLY valid JSON — no markdown, no text outside the JSON. "
                "Return exactly this structure:\n"
                '{"verdict":"consistent","confidence":80,"severity_score":10,'
                '"evidence_quality":"medium","persona_alignment":"aligned",'
                '"recommended_action":"none","short_reason":"One concise sentence."}\n\n'
                "verdict options: consistent, minor_drift, contextual_exception, "
                "persona_breach, severe_breach, insufficient_evidence, bad_faith_challenge\n"
                "evidence_quality options: weak, medium, strong\n"
                "persona_alignment options: aligned, mixed, contradicted, unclear\n"
                "recommended_action options: none, note, warning, public_correction, "
                "bond_penalty, severe_penalty, dismiss_challenge\n"
                "confidence and severity_score are integers 0-100."
            ),
            criteria=(
                "The verdict must be exactly one of: consistent, minor_drift, "
                "contextual_exception, persona_breach, severe_breach, "
                "insufficient_evidence, bad_faith_challenge.\n"
                "persona_breach or severe_breach is only valid if the disputed "
                "action clearly contradicts the specific clause text.\n"
                "insufficient_evidence is the correct verdict when the evidence "
                "does not establish the disputed action or its context.\n"
                "bad_faith_challenge is only valid if the challenge is "
                "misleading, malicious, spammy, or intentionally strips context.\n"
                "The verdict must be a reasonable assessment of the clause, the "
                "action, the evidence, and the owner's response.\n"
                "The response must be valid JSON."
            ),
        )

        verdict = self._normalise_ai_verdict(consensus_json)

        self.verdicts[challenge_id] = self._json(
            {
                "challenge_id": challenge_id,
                "verdict": verdict["verdict"],
                "confidence": verdict["confidence"],
                "severity_score": verdict["severity_score"],
                "evidence_quality": verdict["evidence_quality"],
                "persona_alignment": verdict["persona_alignment"],
                "explanation": verdict["short_reason"],
                "recommended_action": verdict["recommended_action"],
                "resolved_at": resolved_at,
            }
        )

        challenge["status"] = "resolved"
        challenge["resolved_at"] = resolved_at
        challenge["final_verdict"] = verdict["verdict"]
        challenge["confidence"] = verdict["confidence"]
        challenge["short_reason"] = verdict["short_reason"]
        self.challenges[challenge_id] = self._json(challenge)

        # Deterministic trust-score bookkeeping.
        delta = self.SCORE_DELTAS.get(verdict["verdict"], 0)
        score = self._bounded_score(persona.get("trust_score", 100), 100) + delta
        if score < 0:
            score = 0
        if score > 100:
            score = 100
        persona["trust_score"] = score

        if verdict["verdict"] == "minor_drift":
            persona["minor_drifts"] = self._to_int(persona.get("minor_drifts", 0), 0) + 1
        elif verdict["verdict"] == "persona_breach":
            persona["confirmed_breaches"] = self._to_int(persona.get("confirmed_breaches", 0), 0) + 1
        elif verdict["verdict"] == "severe_breach":
            persona["confirmed_breaches"] = self._to_int(persona.get("confirmed_breaches", 0), 0) + 1
            persona["severe_breaches"] = self._to_int(persona.get("severe_breaches", 0), 0) + 1

        # Return persona to active unless other challenges remain open.
        open_left = False
        index = self.persona_challenge_index.get(persona.get("persona_id", ""), "")
        if index != "":
            for cid in index.split("|"):
                other = self._load(self.challenges.get(cid, ""))
                if other.get("status", "") in ["submitted", "awaiting_review"]:
                    open_left = True
                    break
        persona["status"] = "under_review" if open_left else "active"
        persona["updated_at"] = resolved_at
        self.personas[persona.get("persona_id", "")] = self._json(persona)

        return self.verdicts.get(challenge_id, "")

    # ------------------------------------------------------------------
    # Read methods
    # ------------------------------------------------------------------

    @gl.public.view
    def get_persona(self, persona_id: str) -> str:
        return self.personas.get(persona_id, "")

    @gl.public.view
    def get_clause(self, clause_id: str) -> str:
        return self.clauses.get(clause_id, "")

    @gl.public.view
    def get_persona_clauses(self, persona_id: str) -> str:
        index = self.persona_clause_index.get(persona_id, "")
        if index == "":
            return "[]"
        collected = []
        for clause_id in index.split("|"):
            raw = self.clauses.get(clause_id, "")
            if raw != "":
                collected.append(self._load(raw))
        return self._json(collected)

    @gl.public.view
    def get_challenge(self, challenge_id: str) -> str:
        return self.challenges.get(challenge_id, "")

    @gl.public.view
    def get_verdict(self, challenge_id: str) -> str:
        return self.verdicts.get(challenge_id, "")

    @gl.public.view
    def get_owner_response(self, challenge_id: str) -> str:
        return self.responses.get(challenge_id, "")

    @gl.public.view
    def get_persona_score(self, persona_id: str) -> u256:
        persona = self._require_persona_exists(persona_id)
        return u256(self._bounded_score(persona.get("trust_score", 100), 100))

    @gl.public.view
    def get_persona_challenges(self, persona_id: str) -> str:
        index = self.persona_challenge_index.get(persona_id, "")
        if index == "":
            return "[]"
        return self._json(index.split("|"))

    @gl.public.view
    def list_personas(self) -> str:
        index = self.persona_index.get("all", "")
        if index == "":
            return "[]"
        collected = []
        for persona_id in index.split("|"):
            raw = self.personas.get(persona_id, "")
            if raw != "":
                collected.append(self._load(raw))
        return self._json(collected)
