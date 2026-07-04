"use client";

import Link from "next/link";
import { Verdict, VERDICT_META, trustLabel, PersonaStatus } from "@/lib/types";

/* ---------- Verdict Ribbon ---------- */

const VERDICT_STYLES: Record<string, string> = {
  exception: "bg-exception/15 text-exception border-exception/40",
  gold: "bg-gold/15 text-gold border-gold/40",
  cyan: "bg-cyan/15 text-cyan border-cyan/40",
  breach: "bg-breach/15 text-breach border-breach/40",
  slate: "bg-slate/15 text-slate border-slate/40",
  violet: "bg-violet/15 text-violet border-violet/40",
};

export function VerdictRibbon({
  verdict,
  large,
}: {
  verdict: Verdict;
  large?: boolean;
}) {
  const meta = VERDICT_META[verdict];
  return (
    <span
      className={`inline-flex items-center gap-2 border rounded-full font-medium ${
        VERDICT_STYLES[meta.color]
      } ${large ? "px-5 py-2 text-base" : "px-3 py-1 text-xs"}`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current" />
      {meta.label}
    </span>
  );
}

/* ---------- Status Badge ---------- */

const STATUS_STYLES: Record<string, string> = {
  active: "text-exception border-exception/40 bg-exception/10",
  under_review: "text-gold border-gold/40 bg-gold/10",
  paused: "text-slate border-slate/40 bg-slate/10",
  retired: "text-slate border-slate/40 bg-slate/10",
  slashed: "text-breach border-breach/40 bg-breach/10",
  archived: "text-slate border-slate/40 bg-slate/10",
  submitted: "text-cyan border-cyan/40 bg-cyan/10",
  awaiting_review: "text-gold border-gold/40 bg-gold/10",
  resolved: "text-exception border-exception/40 bg-exception/10",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-block px-2.5 py-0.5 rounded-full border text-[11px] uppercase tracking-wider mono ${
        STATUS_STYLES[status] ?? STATUS_STYLES.paused
      }`}
    >
      {status.replace(/_/g, " ")}
    </span>
  );
}

/* ---------- Trust Meter ---------- */

export function TrustMeter({
  score,
  size = 120,
  breaches,
}: {
  score: number;
  size?: number;
  breaches?: number;
}) {
  const r = size / 2 - 8;
  const circ = 2 * Math.PI * r;
  const filled = (score / 100) * circ;
  const color =
    score >= 75 ? "var(--color-exception)" : score >= 60 ? "var(--color-gold)" : "var(--color-breach)";
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="var(--color-smoke)"
            strokeWidth="6"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={color}
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={`${filled} ${circ - filled}`}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span
            className="font-display font-bold"
            style={{ fontSize: size / 3.4, color }}
          >
            {score}
          </span>
        </div>
      </div>
      <div className="text-center">
        <div className="text-sm font-medium">{trustLabel(score)}</div>
        {breaches !== undefined && (
          <div className="text-xs text-slate mt-0.5">
            {breaches === 0 ? "No confirmed breaches" : `${breaches} confirmed breach${breaches > 1 ? "es" : ""}`}
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------- Small pieces ---------- */

export function Mono({ children }: { children: React.ReactNode }) {
  return <span className="mono text-xs text-slate">{children}</span>;
}

export function SectionTitle({
  children,
  sub,
}: {
  children: React.ReactNode;
  sub?: string;
}) {
  return (
    <div className="mb-5">
      <h2 className="text-xl font-semibold tracking-tight">{children}</h2>
      {sub && <p className="text-sm text-slate mt-1">{sub}</p>}
    </div>
  );
}

export function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <div className="panel p-10 text-center">
      <div className="w-10 h-10 mx-auto mb-4 rounded-full border border-smoke flex items-center justify-center text-slate">
        ◦
      </div>
      <h3 className="font-medium mb-1">{title}</h3>
      <p className="text-sm text-slate max-w-md mx-auto">{body}</p>
    </div>
  );
}

export function PrimaryButton({
  children,
  onClick,
  href,
  disabled,
  type,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  href?: string;
  disabled?: boolean;
  type?: "submit" | "button";
}) {
  const cls =
    "inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-violet text-soft font-medium hover:bg-violet/85 transition disabled:opacity-40 disabled:cursor-not-allowed";
  if (href) {
    return (
      <Link href={href} className={cls}>
        {children}
      </Link>
    );
  }
  return (
    <button type={type ?? "button"} onClick={onClick} disabled={disabled} className={cls}>
      {children}
    </button>
  );
}

export function GhostButton({
  children,
  onClick,
  href,
  disabled,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  href?: string;
  disabled?: boolean;
}) {
  const cls =
    "inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl border border-smoke text-soft hover:border-violet/60 hover:bg-violet/5 transition disabled:opacity-40";
  if (href) {
    return (
      <Link href={href} className={cls}>
        {children}
      </Link>
    );
  }
  return (
    <button type="button" onClick={onClick} disabled={disabled} className={cls}>
      {children}
    </button>
  );
}

export const inputCls =
  "w-full bg-ink border border-smoke rounded-xl px-4 py-2.5 text-sm text-soft placeholder:text-slate/50 focus:outline-none focus:border-violet/60 transition";

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <div className="text-sm font-medium mb-1.5">{label}</div>
      {children}
      {hint && <div className="text-xs text-slate mt-1.5">{hint}</div>}
    </label>
  );
}

export function statusLabel(s: PersonaStatus | string) {
  return s.replace(/_/g, " ");
}
