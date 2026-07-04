// Live GenLayer client (genlayer-js 1.1.8).
//
// Set NEXT_PUBLIC_GENLAYER_CONTRACT (and optionally NEXT_PUBLIC_GENLAYER_CHAIN:
// "localnet" | "studionet" | "testnetAsimov" | "testnetBradbury") in
// web/.env.local to run against the deployed PersonaBondProtocol contract
// (contracts/persona_bond.py). Without it, the app uses the local simulation
// in protocol.ts.
//
// Signing: genlayer-js's createClient() will route eth_sendTransaction /
// eth_signTransaction / personal_sign through window.ethereum whenever
// `account` is passed as a plain address string (not an account object) —
// see genlayer-js src/client/client.ts (isAddress branch). So every write in
// this app is signed by your actual injected wallet (MetaMask, Brave Wallet,
// Rabby, etc.), and you'll get a real signing popup. There is no local
// keypair standing in for you; the only exception is the throwaway
// "demo challenger" account below, which exists solely so the
// "Use example data" demo can submit a *second-party* challenge (the
// contract forbids a persona from challenging itself).

import { createClient, createAccount } from "genlayer-js";
import {
  localnet,
  studionet,
  testnetAsimov,
  testnetBradbury,
} from "genlayer-js/chains";
import { TransactionStatus } from "genlayer-js/types";
import type { CalldataEncodable } from "genlayer-js/types";

const CHAINS = { localnet, studionet, testnetAsimov, testnetBradbury } as const;

export const CONTRACT_ADDRESS = process.env
  .NEXT_PUBLIC_GENLAYER_CONTRACT as `0x${string}` | undefined;

export const isLiveMode = !!CONTRACT_ADDRESS;

const chainName = (process.env.NEXT_PUBLIC_GENLAYER_CHAIN ??
  "studionet") as keyof typeof CHAINS;

type EthProvider = {
  request: (a: { method: string; params?: unknown[] }) => Promise<unknown>;
};

function getInjectedProvider(): EthProvider | undefined {
  return (window as unknown as { ethereum?: EthProvider }).ethereum;
}

// The address of the currently connected injected wallet. Set by
// connectInjectedWallet() (called from wallet.tsx). All contract calls sign
// through this address via window.ethereum until it's cleared.
let externalAddress: `0x${string}` | null = null;

export function getConnectedAddress(): string | null {
  return externalAddress;
}

export function clearConnectedAddress(): void {
  externalAddress = null;
}

// Prompts the injected wallet (MetaMask, Brave Wallet, Rabby, etc.) for
// account access and remembers the address for subsequent contract calls.
export async function connectInjectedWallet(): Promise<string> {
  const provider = getInjectedProvider();
  if (!provider) {
    throw new Error(
      "No injected wallet found (window.ethereum is unavailable). Install MetaMask or another EIP-1193 wallet extension."
    );
  }
  const accounts = (await provider.request({
    method: "eth_requestAccounts",
  })) as string[];
  const addr = accounts[0] as `0x${string}` | undefined;
  if (!addr) throw new Error("Wallet returned no accounts");
  externalAddress = addr;
  return addr;
}

function getClient() {
  if (!externalAddress) {
    throw new Error("Wallet not connected");
  }
  return createClient({
    chain: CHAINS[chainName] ?? studionet,
    account: externalAddress,
    provider: getInjectedProvider(),
  });
}

// ---------- demo-challenger (local keypair, not the user's wallet) ----------

const DEMO_CHALLENGER_KEY = "personabond-genlayer-demo-challenger";

function randomPrivateKey(): `0x${string}` {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return ("0x" +
    Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join(
      ""
    )) as `0x${string}`;
}

function getDemoChallengerPk(): `0x${string}` {
  let pk = window.localStorage.getItem(DEMO_CHALLENGER_KEY) as
    | `0x${string}`
    | null;
  if (!pk) {
    pk = randomPrivateKey();
    window.localStorage.setItem(DEMO_CHALLENGER_KEY, pk);
  }
  return pk;
}

export function getDemoChallengerAddress(): string {
  return createAccount(getDemoChallengerPk()).address;
}

function getDemoChallengerClient() {
  return createClient({
    chain: CHAINS[chainName] ?? studionet,
    account: createAccount(getDemoChallengerPk()),
  });
}

async function writeContractAs(
  client: ReturnType<typeof createClient>,
  functionName: string,
  args: CalldataEncodable[] = []
): Promise<unknown> {
  if (!CONTRACT_ADDRESS) throw new Error("NEXT_PUBLIC_GENLAYER_CONTRACT not set");
  const hash = await client.writeContract({
    address: CONTRACT_ADDRESS,
    functionName,
    args,
    value: BigInt(0),
  });
  return client.waitForTransactionReceipt({
    hash,
    status: TransactionStatus.ACCEPTED,
  });
}

export async function readContract<T = unknown>(
  functionName: string,
  args: CalldataEncodable[] = []
): Promise<T> {
  if (!CONTRACT_ADDRESS) throw new Error("NEXT_PUBLIC_GENLAYER_CONTRACT not set");
  // Reads don't require a connected wallet — use a throwaway address so the
  // custom transport still resolves, but the call never triggers a wallet
  // popup (eth_call / view reads aren't in genlayer-js's PROVIDER_METHODS).
  const client = createClient({
    chain: CHAINS[chainName] ?? studionet,
    account: externalAddress ?? "0x0000000000000000000000000000000000000000",
  });
  return (await client.readContract({
    address: CONTRACT_ADDRESS,
    functionName,
    args,
  })) as T;
}

export async function writeContract(
  functionName: string,
  args: CalldataEncodable[] = []
): Promise<unknown> {
  if (!CONTRACT_ADDRESS) throw new Error("NEXT_PUBLIC_GENLAYER_CONTRACT not set");
  return writeContractAs(getClient(), functionName, args);
}

// Convenience wrappers matching PersonaBondProtocol methods.

export const contract = {
  createPersona: (
    personaName: string,
    personaType: string,
    summary: string,
    charterUri: string,
    charterHash: string
  ) =>
    writeContract("create_persona", [
      personaName,
      personaType,
      summary,
      charterUri,
      charterHash,
      new Date().toISOString(),
    ]),

  addClause: (
    personaId: string,
    category: string,
    text: string,
    strictness: string,
    exceptionsSummary: string
  ) =>
    writeContract("add_clause", [
      personaId,
      category,
      text,
      strictness,
      exceptionsSummary,
    ]),

  submitChallenge: (
    personaId: string,
    clauseId: string,
    disputedAction: string,
    evidenceUri: string,
    evidenceHash: string,
    contextUri: string,
    allegedSeverity: string,
    explanation: string
  ) =>
    writeContract("submit_challenge", [
      personaId,
      clauseId,
      disputedAction,
      evidenceUri,
      evidenceHash,
      contextUri,
      allegedSeverity,
      explanation,
      new Date().toISOString(),
    ]),

  submitOwnerResponse: (
    challengeId: string,
    responseUri: string,
    responseHash: string,
    responseSummary: string,
    claimsException: boolean
  ) =>
    writeContract("submit_owner_response", [
      challengeId,
      responseUri,
      responseHash,
      responseSummary,
      claimsException,
      new Date().toISOString(),
    ]),

  requestResolution: (challengeId: string) =>
    writeContract("request_resolution", [
      challengeId,
      new Date().toISOString(),
    ]),

  submitChallengeAsDemoChallenger: (
    personaId: string,
    clauseId: string,
    disputedAction: string,
    evidenceUri: string,
    evidenceHash: string,
    contextUri: string,
    allegedSeverity: string,
    explanation: string
  ) =>
    writeContractAs(getDemoChallengerClient(), "submit_challenge", [
      personaId,
      clauseId,
      disputedAction,
      evidenceUri,
      evidenceHash,
      contextUri,
      allegedSeverity,
      explanation,
      new Date().toISOString(),
    ]),

  getPersona: (personaId: string) => readContract<string>("get_persona", [personaId]),
  getClause: (clauseId: string) => readContract<string>("get_clause", [clauseId]),
  getPersonaClauses: (personaId: string) =>
    readContract<string>("get_persona_clauses", [personaId]),
  getChallenge: (challengeId: string) =>
    readContract<string>("get_challenge", [challengeId]),
  getVerdict: (challengeId: string) => readContract<string>("get_verdict", [challengeId]),
  getOwnerResponse: (challengeId: string) =>
    readContract<string>("get_owner_response", [challengeId]),
  getPersonaChallenges: (personaId: string) =>
    readContract<string>("get_persona_challenges", [personaId]),
  listPersonas: () => readContract<string>("list_personas", []),
};
