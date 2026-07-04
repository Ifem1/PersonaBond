import Link from "next/link";

const STEPS = [
  {
    n: "01",
    title: "Define your persona",
    body: "Write a public charter: your values, behavioural commitments, prohibited actions, and allowed exceptions.",
  },
  {
    n: "02",
    title: "Publish the charter",
    body: "The charter is registered on GenLayer. Your persona starts with a trust score of 100 and a clean public record.",
  },
  {
    n: "03",
    title: "The public can challenge",
    body: "Anyone can submit a specific action, a specific clause, and public evidence of the contradiction.",
  },
  {
    n: "04",
    title: "You respond",
    body: "Before any judgement, you can add context, claim an exception, correct the record, or dispute the evidence.",
  },
  {
    n: "05",
    title: "GenLayer validators judge",
    body: "Validators read the charter, the action, the evidence, and your response — then reach consensus on a verdict.",
  },
  {
    n: "06",
    title: "The public record updates",
    body: "The verdict, confidence, and trust score change become part of your permanent public consistency record.",
  },
];

const USE_CASES = [
  {
    who: "For creators",
    what: "it creates trust.",
    detail: "Disclosure promises and content boundaries become verifiable, not just claimed.",
  },
  {
    who: "For brands",
    what: "it makes promises testable.",
    detail: "Marketing ethics and product commitments carry a public, reviewable record.",
  },
  {
    who: "For AI agents",
    what: "it anchors behaviour.",
    detail: "Declared behavioural boundaries become a charter the public can hold the agent to.",
  },
  {
    who: "For DAOs",
    what: "it keeps representatives accountable.",
    detail: "Ambassadors speak with a bonded persona; misrepresentation has consequences.",
  },
];

export default function LandingPage() {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6">
      {/* Hero */}
      <section className="pt-24 pb-20 text-center">
        <div className="inline-block mono text-xs text-cyan border border-cyan/30 bg-cyan/5 rounded-full px-4 py-1.5 mb-8">
          A consistency layer powered by GenLayer consensus
        </div>
        <h1 className="text-4xl sm:text-6xl font-bold tracking-tight leading-[1.05] max-w-3xl mx-auto">
          Stake your persona.
          <br />
          <span className="bg-gradient-to-r from-violet to-cyan bg-clip-text text-transparent">
            Prove your consistency.
          </span>
        </h1>
        <p className="text-slate text-lg max-w-2xl mx-auto mt-6 leading-relaxed">
          PersonaBond lets creators, brands, AI agents, and communities publish
          a public persona charter, then use GenLayer consensus to judge
          whether future actions stay aligned with it.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mt-10">
          <Link
            href="/create"
            className="px-8 py-3.5 rounded-xl bg-violet font-medium hover:bg-violet/85 transition"
          >
            Create Persona Charter
          </Link>
          <Link
            href="/explore"
            className="px-8 py-3.5 rounded-xl border border-smoke hover:border-violet/60 hover:bg-violet/5 transition"
          >
            Explore Public Personas
          </Link>
        </div>
      </section>

      {/* What is staked */}
      <section className="py-16">
        <div className="panel panel-glow p-8 sm:p-12 grid md:grid-cols-2 gap-10 items-center">
          <div>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight mb-4">
              What is being staked?
            </h2>
            <p className="text-slate leading-relaxed mb-4">
              Your public values should mean something. When you bond a
              persona, your reputation itself is the stake: every charter
              clause is a public commitment, and every verdict is a permanent
              entry in your consistency record.
            </p>
            <p className="text-slate leading-relaxed">
              Not cancellation. Not gossip. Not popularity. PersonaBond only
              asks one structured question:
            </p>
            <blockquote className="mt-4 border-l-2 border-violet pl-4 text-soft font-medium">
              Did this specific action violate this specific declared persona?
            </blockquote>
          </div>
          <div className="space-y-3">
            {[
              ["Reputation Bond", "Your trust score and public record are the stake. Default for every persona."],
              ["Badge Bond", "A verified badge or trust marker that can be suspended after a serious breach."],
              ["Access Bond", "DAOs can require good standing to keep ambassador access."],
            ].map(([t, b]) => (
              <div key={t} className="bg-ink border border-smoke rounded-xl p-4">
                <div className="font-medium text-sm mb-1">{t}</div>
                <div className="text-xs text-slate leading-relaxed">{b}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-16">
        <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-center mb-3">
          How challenges work
        </h2>
        <p className="text-slate text-center max-w-xl mx-auto mb-12">
          A structured loop, not a pile-on. Every stage is public and every
          verdict is nuanced.
        </p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {STEPS.map((s) => (
            <div key={s.n} className="panel p-6">
              <div className="mono text-cyan text-sm mb-3">{s.n}</div>
              <h3 className="font-semibold mb-2">{s.title}</h3>
              <p className="text-sm text-slate leading-relaxed">{s.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* GenLayer */}
      <section className="py-16">
        <div className="panel panel-glow p-8 sm:p-12 text-center">
          <div className="mono text-xs text-violet uppercase tracking-widest mb-4">
            Why GenLayer
          </div>
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight max-w-2xl mx-auto mb-6">
            Persona consistency cannot be judged by simple code alone.
          </h2>
          <p className="text-slate max-w-2xl mx-auto leading-relaxed">
            GenLayer validators review the charter, action, evidence, and
            context, then reach consensus on whether the persona stayed
            aligned or was breached. Verdicts include confidence, severity,
            evidence quality, and a reason — not just a binary outcome.
          </p>
          <div className="flex flex-wrap justify-center gap-2 mt-8">
            {["consistent", "minor drift", "contextual exception", "persona breach", "severe breach", "insufficient evidence", "bad-faith challenge"].map((v) => (
              <span key={v} className="mono text-xs px-3 py-1.5 rounded-full border border-smoke text-slate">
                {v}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Use cases */}
      <section className="py-16">
        <div className="grid sm:grid-cols-2 gap-4">
          {USE_CASES.map((u) => (
            <div key={u.who} className="panel p-6">
              <h3 className="font-semibold">
                <span className="text-violet">{u.who}</span>, {u.what}
              </h3>
              <p className="text-sm text-slate mt-2 leading-relaxed">{u.detail}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 text-center">
        <h2 className="text-3xl font-semibold tracking-tight mb-4">
          Public values deserve public accountability.
        </h2>
        <p className="text-slate mb-8">
          Turn public promises into reviewable commitments.
        </p>
        <Link
          href="/create"
          className="px-8 py-3.5 rounded-xl bg-violet font-medium hover:bg-violet/85 transition inline-block"
        >
          Create Persona Charter
        </Link>
      </section>
    </div>
  );
}
