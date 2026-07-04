"use client";

import { useEffect, useState } from "react";
import { listPersonas } from "@/lib/protocol";
import { Persona, PERSONA_TYPE_LABELS, PersonaType } from "@/lib/types";
import { PersonaCard } from "@/components/persona-card";
import { EmptyState, PrimaryButton } from "@/components/ui";

type Filter = "all" | PersonaType | "active" | "under_review" | "high_trust" | "recently_challenged";

const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "creator", label: "Creators" },
  { id: "brand", label: "Brands" },
  { id: "ai_agent", label: "AI Agents" },
  { id: "dao_representative", label: "DAO Representatives" },
  { id: "community_leader", label: "Community Leaders" },
  { id: "protocol_ambassador", label: "Protocol Ambassadors" },
  { id: "active", label: "Active" },
  { id: "under_review", label: "Under Review" },
  { id: "high_trust", label: "High Trust" },
  { id: "recently_challenged", label: "Recently Challenged" },
];

export default function ExplorePage() {
  const [personas, setPersonas] = useState<Persona[]>([]);
  const [filter, setFilter] = useState<Filter>("all");
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const refresh = async () => {
      const data = await listPersonas();
      if (!cancelled) {
        setPersonas(data);
        setLoaded(true);
      }
    };
    refresh();
    window.addEventListener("personabond-update", refresh);
    return () => {
      cancelled = true;
      window.removeEventListener("personabond-update", refresh);
    };
  }, []);

  const filtered = personas.filter((p) => {
    switch (filter) {
      case "all":
        return true;
      case "active":
      case "under_review":
        return p.status === filter;
      case "high_trust":
        return p.trustScore >= 90;
      case "recently_challenged":
        return p.totalChallenges > 0;
      default:
        return p.type === filter;
    }
  });

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
      <div className="mb-10">
        <h1 className="text-3xl font-bold tracking-tight mb-2">
          Explore Public Personas
        </h1>
        <p className="text-slate">
          A public directory of bonded personas and their consistency records.
        </p>
      </div>

      <div className="flex flex-wrap gap-2 mb-8">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            className={`px-3.5 py-1.5 rounded-full text-sm border transition ${
              filter === f.id
                ? "border-violet bg-violet/15 text-soft"
                : "border-smoke text-slate hover:text-soft hover:border-violet/40"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {!loaded ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="panel h-56 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="space-y-6">
          <EmptyState
            title="No personas here yet"
            body={
              filter === "all"
                ? "No personas have been bonded yet. Create the first public charter and make consistency visible."
                : `No personas match the “${FILTERS.find((f) => f.id === filter)?.label}” filter yet.`
            }
          />
          {filter === "all" && (
            <div className="text-center">
              <PrimaryButton href="/create">Create Persona Charter</PrimaryButton>
            </div>
          )}
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((p) => (
            <PersonaCard key={p.personaId} persona={p} />
          ))}
        </div>
      )}

      <p className="text-xs text-slate mt-10 mono">
        {filtered.length} persona{filtered.length !== 1 && "s"} ·{" "}
        {Object.keys(PERSONA_TYPE_LABELS).length} persona types supported
      </p>
    </div>
  );
}
