import type { Metadata } from "next";
import Link from "next/link";
import evidence from "@/lib/research/role-and-bridge-evidence.json";

const canonical = "https://app.ayzo.io/research/developer-history-evidence";
const title = "Developer wallet history: contract creation and administrative roles | AYZO";
const description = "Separate contract deployment, proxy implementation and observed authority changes from identity and ownership claims.";
export const metadata: Metadata = { title, description, alternates: { canonical }, robots: { index: true, follow: true }, openGraph: { title, description, url: canonical, type: "article" } };
export default function DeveloperHistoryEvidence() {
  const d = evidence.developer;
  const schema = { "@context": "https://schema.org", "@type": "Article", headline: title, description, mainEntityOfPage: canonical, author: { "@type": "Organization", name: "AYZO", url: "https://ayzo.io/" }, citation: d.sources.map(s => s.url) };
  return (
    <main className="mx-auto w-full max-w-4xl space-y-8 px-6 py-14 text-zinc-300">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
      <header className="space-y-3"><p className="text-sm font-medium text-cyan-300">AYZO · Research methodology · Developer history</p><h1 className="text-3xl font-semibold text-white">Does a contract deployer identify its current controller?</h1><p>No. Transaction sender, immediate creator, implementation and administrative authority can be distinct. Attribute each observation to its own chain, block and evidence source.</p></header>
      <section className="space-y-3"><h2 className="text-xl font-semibold text-white">What can the ledger establish?</h2><p>Ethereum transaction receipts provide the created contract address for top-level creation transactions. Factory-mediated creation requires evidence of the internal creation operation. CREATE2 also permits deterministic address derivation from the creating address, salt and initialization code hash; the resulting address alone is not proof of a human developer&apos;s identity.</p><p>ERC-1967 defines conventional storage locations for implementation, beacon and optional admin addresses. Read them at the relevant block, where supported, and inspect the actual authorization logic. Other proxy schemes may use different mechanisms, and an empty admin slot does not establish that upgrades are impossible.</p></section>
      <section className="space-y-3"><h2 className="text-xl font-semibold text-white">Illustrative role history</h2><p>In this fictional example, sender {d.creation.transactionSender} initiates creation through {d.creation.createdBy} for contract {d.creation.contract}. The immediate creator and the sender are distinct labels.</p>
        <table className="w-full text-left text-sm"><caption className="mb-2 text-left">Synthetic observations — not actual Ethereum blocks.</caption><thead><tr className="border-b border-zinc-700"><th scope="col" className="p-2">Block</th><th scope="col" className="p-2">Admin observation</th><th scope="col" className="p-2">Implementation observation</th></tr></thead><tbody>{d.observations.map(row => <tr key={row.block} className="border-b border-zinc-800"><td className="p-2">{row.block}</td><td className="p-2">{row.admin ?? "Unavailable"}</td><td className="p-2">{row.implementation ?? "Unavailable"}</td></tr>)}</tbody></table>
        <p>The two available snapshots differ in both fields. This shows an illustrative difference between observations, not the exact time or cause of a change. Block 300 has no observation: it cannot establish revocation, zero authority or unchanged state.</p>
        <p><a className="text-cyan-300 underline" href="/api/public/research/role-and-bridge-evidence">Read the synthetic JSON reference</a></p>
      </section>
      <section className="space-y-3"><h2 className="text-xl font-semibold text-white">Verification and limitations</h2><p>Record the chain ID, contract address, creation receipt or trace, block reference, relevant storage or role evidence and coverage limits. Distinguish funding source, deployment and actual permissions. Do not infer common ownership, beneficial identity, malicious intent or safety solely from these relationships.</p><p>{evidence.scope}</p><ul className="list-disc list-inside">{d.sources.map(s => <li key={s.url}><a className="text-cyan-300 underline" href={s.url}>{s.title}</a></li>)}</ul><Link className="text-cyan-300 underline" href="/research">All research cases</Link></section>
    </main>
  );
}
