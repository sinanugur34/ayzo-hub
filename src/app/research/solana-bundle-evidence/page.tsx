import type { Metadata } from "next";
import Link from "next/link";
import evidence from "@/lib/research/solana-bundle-evidence.json";

const canonical = "https://app.ayzo.io/research/solana-bundle-evidence";
const title = "Solana bundle detection: evidence versus same-slot inference | AYZO";
const description = "A transparent method for interpreting Solana bundle evidence, including a reproducible mathematical example of same-slot ambiguity and explicit source limitations.";
export const metadata: Metadata = {
  title, description, alternates: { canonical },
  robots: { index: true, follow: true },
  openGraph: { title, description, url: canonical, type: "article" },
};

export default function SolanaBundleEvidencePage() {
  const schema = {
    "@context": "https://schema.org", "@type": "Article",
    headline: title, description, mainEntityOfPage: canonical,
    author: { "@type": "Organization", name: "AYZO", url: "https://ayzo.io/" },
    publisher: { "@type": "Organization", name: "AYZO", url: "https://ayzo.io/" },
    citation: evidence.sourceReferences.map(source => source.url),
  };
  return (
    <main className="mx-auto w-full max-w-4xl space-y-8 px-6 py-14 text-zinc-300">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
      <header className="space-y-3">
        <p className="text-sm font-medium text-cyan-300">AYZO · Research methodology · Solana</p>
        <h1 className="text-3xl font-semibold text-white sm:text-4xl">Does the same Solana slot prove a Jito bundle?</h1>
        <p>No. Transactions recorded in the same slot share a ledger observation, but that observation alone cannot establish the submission mechanism, bundle membership or common wallet ownership. This article describes a method for separating these claims, not a measured evaluation of AYZO detection accuracy.</p>
      </header>
      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-white">What the primary sources establish</h2>
        <p>Jito documents a bundle as a batch of at most five transactions with ordered, atomic execution. Its status interface can report a bundle identifier, transaction signatures, slot and confirmation status. An accepted submission is not itself confirmation that the batch landed.</p>
        <p>Solana exposes confirmed block and transaction information through its RPC methods. A block records included transactions; inclusion by itself does not identify which external submission service was used.</p>
        <p>A missing bundle-status result may indicate unavailable or expired records. Jito also describes circumstances where transactions from a discarded block can be broadcast again outside the original atomic execution path. Treat those cases as unresolved rather than as proof that no bundle existed.</p>
        <p>Sources: <a className="text-cyan-300 underline" href={evidence.sourceReferences[0].url}>Jito documentation</a> · <a className="text-cyan-300 underline" href={evidence.sourceReferences[1].url}>Solana getBlock</a> · <a className="text-cyan-300 underline" href={evidence.sourceReferences[2].url}>Solana getTransaction</a></p>
      </section>
      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-white">Why an equal-slot rule creates ambiguous candidates</h2>
        <p>In an illustrative slot containing n distinct transactions, an equal-slot-only rule produces n × (n − 1) / 2 unordered transaction pairs. It cannot distinguish related transactions from unrelated ones without additional information.</p>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <caption className="mb-2 text-left">Synthetic mathematical examples — no observed block data.</caption>
            <thead><tr className="border-b border-zinc-700"><th scope="col" className="p-2">Illustrative transaction count</th><th scope="col" className="p-2">Possible unordered same-slot pairs</th></tr></thead>
            <tbody>{evidence.examples.map(row => <tr key={row.transactionCount} className="border-b border-zinc-800"><th scope="row" className="p-2">{row.transactionCount.toLocaleString("en-US")}</th><td className="p-2">{row.sameSlotPairs.toLocaleString("en-US")}</td></tr>)}</tbody>
          </table>
        </div>
        <p>These counts are not bundle counts or a false-positive rate. Measuring either would require observed transactions and reliable bundle labels for an explicitly defined sample.</p>
        <p><a className="text-cyan-300 underline" href="/api/public/research/solana-bundle-evidence">Read the reproducible examples (JSON)</a></p>
      </section>
      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-white">Recommended evidence labels</h2>
        <dl className="space-y-3">
          <dt className="font-semibold text-white">Bundle record corroborated</dt>
          <dd>Preserve a source-attributed bundle record, its exact signature list, reported slot, and confirmation status. Compare against independently retrieved transaction records. This supports the reported membership, not a real-world ownership claim.</dd>
          <dt className="font-semibold text-white">Observed transaction relationship</dt>
          <dd>Describe the exact recorded interaction or funding relationship where evidence supports it. Shared infrastructure and services may create relationships among independent users.</dd>
          <dt className="font-semibold text-white">Same-slot signal only</dt>
          <dd>Report temporal co-occurrence as an observation. Do not label a transaction as a confirmed bundle based solely on that signal.</dd>
          <dt className="font-semibold text-white">Unknown or incomplete</dt>
          <dd>Retain the missing-data reason and avoid treating unavailable records as a negative finding or assurance of safety.</dd>
        </dl>
        <p>These labels are an educational interpretation framework, not a claim that AYZO currently exposes these exact UI labels.</p>
      </section>
      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-white">Scope and reproducibility</h2>
        <p>{evidence.scope} The accompanying source fixture and arithmetic tests can reproduce the illustrative counts. A future empirical evaluation would need an independently collected sample with known positive and negative labels and explicit treatment of missing observations.</p>
        <p><a className="text-cyan-300 underline" href="https://ayzo.io/solana-bundle-checker/">AYZO Solana Bundle Checker</a> · <a className="text-cyan-300 underline" href="https://ayzo.io/methodology/">Evidence methodology</a> · <Link href="/coverage-evidence" className="text-cyan-300 underline">Declared coverage dataset</Link></p>
      </section>
    </main>
  );
}
