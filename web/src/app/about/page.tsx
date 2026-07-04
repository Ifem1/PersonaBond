import Link from "next/link";

export default function AboutPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
      <h1 className="text-3xl font-bold tracking-tight mb-6">
        About PersonaBond
      </h1>

      <div className="space-y-10 text-slate leading-relaxed">
        <section>
          <p className="text-lg text-soft mb-4">
            PersonaBond is a public consistency accountability protocol — a
            trust ledger for creators, brands, AI agents, DAO representatives,
            and public personas.
          </p>
          <p>
            When you bond a persona, you publish a charter: the values,
            commitments, and boundaries you publicly stand for. From then on,
            anyone can challenge whether a later public action stayed
            consistent with that charter. GenLayer validators — not the
            frontend, not a mob — interpret the evidence and reach a
            consensus verdict.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-soft mb-3">
            What PersonaBond is not
          </h2>
          <p className="mb-3">
            PersonaBond is not for cancelling people. It is not a gossip
            board, a popularity contest, or a punishment platform. It never
            asks whether someone is good or bad. It asks exactly one
            structured question:
          </p>
          <blockquote className="border-l-2 border-violet pl-4 text-soft font-medium">
            Did this specific action violate this specific declared persona
            charter?
          </blockquote>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-soft mb-3">
            Why GenLayer
          </h2>
          <p>
            Persona consistency cannot be judged by simple code alone. A
            traditional smart contract can verify a payment or a signature —
            it cannot decide whether a sponsored post crossed a stated
            boundary, or whether a public statement was a justified exception.
            GenLayer validators read the charter, the disputed action, the
            evidence, and the owner&apos;s response, then reach consensus on a
            nuanced verdict: from <em>consistent</em> through{" "}
            <em>minor drift</em> and <em>contextual exception</em> to{" "}
            <em>persona breach</em> — and, when challenges mislead,{" "}
            <em>bad-faith challenge</em>.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-soft mb-3">
            Built-in safeguards
          </h2>
          <ul className="space-y-2 list-disc pl-5">
            <li>Every challenge must name a specific clause and provide public evidence.</li>
            <li>Vague or evidence-free accusations are blocked at submission.</li>
            <li>Persona owners always get a response window before judgement.</li>
            <li>Context-stripping challenges can be ruled bad-faith.</li>
            <li>Verdicts carry confidence, severity, and evidence-quality scores — never just a label.</li>
            <li>Private messages, doxxing, and unverifiable rumours are not admissible evidence.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-soft mb-3">The core loop</h2>
          <div className="mono text-xs bg-ink border border-smoke rounded-xl p-4 overflow-x-auto">
            define persona → publish charter → submit challenge → owner
            responds → GenLayer judges → public record updates
          </div>
        </section>

        <div className="pt-4">
          <Link
            href="/create"
            className="inline-block px-8 py-3.5 rounded-xl bg-violet text-soft font-medium hover:bg-violet/85 transition"
          >
            Create Persona Charter
          </Link>
        </div>
      </div>
    </div>
  );
}
