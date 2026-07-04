# PersonaBond

**Stake your persona. Prove your consistency.**

PersonaBond is a public consistency accountability protocol. Creators, brands, AI agents, DAO representatives, and public personas publish a **persona charter** — the values and commitments they publicly stand for — and the public can challenge whether later actions stayed consistent with it. **GenLayer validators** interpret the charter, the disputed action, the evidence, and the owner's response, then reach a consensus verdict.

The core loop:

```
define persona → publish charter → submit challenge → owner responds → GenLayer judges → public record updates
```

## Repository layout

| Path | Description |
|---|---|
| [`contracts/persona_bond.py`](contracts/persona_bond.py) | `PersonaBondProtocol` — the GenLayer intelligent contract (deterministic registry + non-deterministic consensus judgement via `gl.eq_principle.prompt_comparative`). |
| [`web/`](web/) | Next.js 16 + TypeScript + Tailwind 4 frontend. |

## Frontend

```bash
cd web
npm install
npm run dev   # http://localhost:3000
```

Routes: `/` (landing), `/explore`, `/create` (guided charter builder), `/persona/[id]`, `/persona/[id]/challenge`, `/challenge/[id]` (challenge room + consensus viewer), `/challenge/[id]/respond`, `/verdicts`, `/dashboard`, `/about`.

### Data mode

The frontend currently runs in **local simulation mode**: [`web/src/lib/protocol.ts`](web/src/lib/protocol.ts) mirrors the contract API one-to-one, persists state in `localStorage`, seeds four demo personas (Neutral Research Agent, Ethical Creator, Meridian DAO Ambassador, Hearthstone Family Brand) with resolved example challenges, and simulates the validator consensus (including the ~2.6s deliberation delay and the canonical verdict object).

**Live mode:** [genlayer-js 1.1.8](https://www.npmjs.com/package/genlayer-js) (pinned exact) is installed, and [`web/src/lib/genlayer.ts`](web/src/lib/genlayer.ts) provides a ready client (`createClient` / `readContract` / `writeContract` / `waitForTransactionReceipt`) with wrappers for every `PersonaBondProtocol` method. Deploy the contract, copy `web/.env.local.example` to `web/.env.local`, and set `NEXT_PUBLIC_GENLAYER_CONTRACT` (and optionally `NEXT_PUBLIC_GENLAYER_CHAIN`: `localnet` | `studionet` | `testnetAsimov` | `testnetBradbury`). Wallet connect uses `window.ethereum` when available and falls back to a persistent demo address otherwise.

### Trust score model (deterministic, mirrors contract)

Personas start at 100. `minor_drift` −3, `persona_breach` −12, `severe_breach` −25; `consistent`, `contextual_exception`, `insufficient_evidence`, and `bad_faith_challenge` leave the owner's score unchanged.

## Contract

Deploy `contracts/persona_bond.py` with [GenLayer Studio](https://studio.genlayer.com) or the GenLayer CLI. Write methods: `create_persona`, `add_clause`, `update_charter`, `submit_challenge`, `submit_owner_response`, `request_resolution`. Read methods: `get_persona`, `get_clause`, `get_persona_clauses`, `get_challenge`, `get_verdict`, `get_owner_response`, `get_persona_score`, `get_persona_challenges`, `list_personas`.

`request_resolution` runs the non-deterministic evaluation prompt and stores a small canonical JSON verdict:

```json
{
  "verdict": "persona_breach",
  "confidence": 84,
  "severity_score": 71,
  "evidence_quality": "strong",
  "persona_alignment": "contradicted",
  "recommended_action": "bond_penalty",
  "short_reason": "The sponsored promotion directly conflicts with the persona's explicit disclosure commitment."
}
```

## Product boundary

PersonaBond never judges whether a person is good or bad. It answers exactly one question: *Did this specific action violate this specific declared persona charter?* Challenges require a specific clause, a specific action, and public evidence; owners always get a response window; misleading challenges can be ruled `bad_faith_challenge`.
