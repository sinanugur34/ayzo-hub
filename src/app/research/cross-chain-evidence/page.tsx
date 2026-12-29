import type { Metadata } from "next";
import Link from "next/link";
import evidence from "@/lib/research/role-and-bridge-evidence.json";

const canonical = "https://app.ayzo.io/research/cross-chain-evidence";
const title = "Cross-chain evidence: matching protocol messages without overclaiming | AYZO";
const description = "Reproducible synthetic message matching with source, destination, finality and execution limitations.";
export const metadata: Metadata = { title, description, alternates: { canonical }, robots: { index: true, follow: true }, openGraph: { title, description, url: canonical, type: "article" } };
export default function CrossChainEvidence() {
  const b = evidence.bridge;
  const matches = (c: typeof b.candidates[number]) => c.chain === b.source.chain && c.emitter === b.source.emitter && c.sequence === b.source.sequence && c.destinationChain === b.source.destinationChain;
  const schema = { "@context": "https://schema.org", "@type": "Article", headline: title, description, mainEntityOfPage: canonical, author: { "@type": "Organization", name: "AYZO", url: "https://ayzo.io/" }, citation: b.sources.map(s => s.url) };
  return (
    <main className="mx-auto w-full max-w-4xl space-y-8 px-6 py-14 text-zinc-300">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
      <header className="space-y-3"><p className="text-sm font-medium text-cyan-300">AYZO · Research methodology · Cross-chain evidence</p><h1 className="text-3xl font-semibold text-white">How can cross-chain messages be correlated?</h1><p>Use a protocol-specific message identifier and verify the source and destination evidence. Similar timing, value or address appearance alone does not prove that two transactions belong to the same transfer.</p></header>
      <section className="space-y-3"><h2 className="text-xl font-semibold text-white">Wormhole example and evidence limits</h2><p>Wormhole identifies an emitted message using its emitter chain, emitter address and sequence. The identifier must be interpreted with finality and reorganization risk. Signed VAA availability is distinct from successful execution on a destination chain.</p><p>For a token-transfer investigation, also verify the relevant application payload, asset representation, destination and execution record. Generic messages need not be token transfers. Protocol chain identifiers are not necessarily native chain IDs.</p></section>
      <section className="space-y-3"><h2 className="text-xl font-semibold text-white">Synthetic correlation test</h2><p>The fictional source record uses protocol chain {b.source.chain}, emitter {b.source.emitter}, sequence {b.source.sequence} and intended destination {b.source.destinationChain}. These are demonstration labels, not valid on-chain identifiers.</p>
        <div className="overflow-x-auto"><table className="w-full text-left text-sm"><caption className="mb-2 text-left">Illustrative candidate records — no actual VAA or transaction.</caption><thead><tr className="border-b border-zinc-700"><th scope="col" className="p-2">Candidate</th><th scope="col" className="p-2">Emitter</th><th scope="col" className="p-2">Sequence</th><th scope="col" className="p-2">Destination</th><th scope="col" className="p-2">Field match</th></tr></thead><tbody>{b.candidates.map(c => <tr key={c.label} className="border-b border-zinc-800"><th scope="row" className="p-2">{c.label}</th><td className="p-2">{c.emitter}</td><td className="p-2">{c.sequence}</td><td className="p-2">{c.destinationChain}</td><td className="p-2">{matches(c) ? "Yes" : "No"}</td></tr>)}</tbody></table></div>
        <p>{b.candidates.filter(matches).length} of {b.candidates.length} synthetic candidates passes the equality checks. That is a logical example, not a measured accuracy rate or a proof of execution. Destination must be derived from the appropriate payload, not assumed to be part of the VAA identifier itself.</p>
        <p><a className="text-cyan-300 underline" href="/api/public/research/role-and-bridge-evidence">Read the synthetic JSON reference</a></p>
      </section>
      <section className="space-y-3"><h2 className="text-xl font-semibold text-white">Verification and limitations</h2><p>Preserve source transaction, emitter, protocol identifier, message payload, signature verification status, finality and destination receipt where available. If any required evidence is missing, report it as unresolved. Do not infer completed delivery from message availability, identical beneficial owners from cross-chain activity, or comprehensive bridge coverage from one protocol.</p><p>{evidence.scope}</p><ul className="list-disc list-inside">{b.sources.map(s => <li key={s.url}><a className="text-cyan-300 underline" href={s.url}>{s.title}</a></li>)}</ul><Link className="text-cyan-300 underline" href="/research">All research cases</Link></section>
    </main>
  );
}
