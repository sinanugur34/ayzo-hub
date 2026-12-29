import type { Metadata } from "next";
import Link from "next/link";
import evidence from "@/lib/research/funding-provenance.json";

const canonical = "https://app.ayzo.io/research/funding-provenance";
const title = "Wallet funding provenance: direct sources, shared funders and attribution limits | AYZO";
const description = "A reproducible funding graph example explaining direct transfers, shared funders, multi-hop paths and the limits of ownership inference.";
export const metadata: Metadata = {
  title, description, alternates: { canonical },
  robots: { index: true, follow: true },
  openGraph: { title, description, url: canonical, type: "article" },
};
const incoming = (account: string) => evidence.edges.filter(edge => edge.to === account);
const total = (account: string) => incoming(account).reduce((sum, edge) => sum + edge.amount, 0);

export default function FundingProvenancePage() {
  const schema = {
    "@context": "https://schema.org", "@type": "Article",
    headline: title, description, mainEntityOfPage: canonical,
    author: { "@type": "Organization", name: "AYZO", url: "https://ayzo.io/" },
    publisher: { "@type": "Organization", name: "AYZO", url: "https://ayzo.io/" },
    citation: evidence.sources.map(source => source.url),
  };
  return (
    <main className="mx-auto w-full max-w-4xl space-y-8 px-6 py-14 text-zinc-300">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
      <header className="space-y-3">
        <p className="text-sm font-medium text-cyan-300">AYZO · Research methodology · Funding provenance</p>
        <h1 className="text-3xl font-semibold text-white sm:text-4xl">What can wallet funding evidence actually establish?</h1>
        <p>A direct funding record describes a transfer or spent output, not the economic origin of all funds held by a wallet. A common funder can serve unrelated users. Distinguish the ledger observation from a proposed explanation.</p>
      </header>
      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-white">Network-specific observations</h2>
        <p>On Bitcoin, a non-coinbase input identifies a prior transaction output by its transaction ID and index. The spent output is an exact ledger reference. Where several inputs and outputs are combined, attributing particular input value to a particular output requires an additional allocation rule.</p>
        <p>On Ethereum, the transaction RPC exposes sender, destination and native value; its receipt provides execution status and logs. A top-level transaction alone is not a complete record of token transfers or contract-mediated value flows. Contract creation, execution failures, event semantics and trace availability require distinct treatment.</p>
        <p>Preserve network, transaction reference, asset, raw amount, observation time or block, confirmation status and source. Do not equate the earliest returned transfer with the first-ever funding event if historical coverage is limited.</p>
        <ul className="list-disc list-inside">{evidence.sources.map(source => <li key={source.url}><a className="text-cyan-300 underline" href={source.url}>{source.title}</a></li>)}</ul>
      </section>
      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-white">Synthetic directed funding graph</h2>
        <p>All entries below are invented, in units of a single illustrative asset. They are not observations from real wallets.</p>
        <table className="w-full text-left text-sm">
          <caption className="mb-2 text-left">Directed transfers in the illustrative sample</caption>
          <thead><tr className="border-b border-zinc-700"><th scope="col" className="p-2">From</th><th scope="col" className="p-2">To</th><th scope="col" className="p-2">Amount</th></tr></thead>
          <tbody>{evidence.edges.map(edge => <tr key={edge.id} className="border-b border-zinc-800"><td className="p-2">{edge.from}</td><td className="p-2">{edge.to}</td><td className="p-2">{edge.amount}</td></tr>)}</tbody>
        </table>
        <p>A receives {total("A")} units in the example: 60 from F and 40 from G. B receives {total("B")} from F. F is therefore a shared direct funder within this sample. This does not imply A and B have the same owner.</p>
        <p>C receives {total("C")} from A. There is a two-hop path F → A → C and another G → A → C. The existence of either path does not establish which incoming units A forwarded to C. A proportional allocation would be an assumption, not an observed fact. The example is incomplete and does not represent wallet balances.</p>
        <p><a className="text-cyan-300 underline" href="/api/public/research/funding-provenance">Read the exact synthetic graph (JSON)</a></p>
      </section>
      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-white">Evidence reporting rules</h2>
        <ul className="list-disc list-inside space-y-2">
          <li>Separate direct observed transfers from inferred multi-hop attribution.</li>
          <li>Keep assets, denominations, fees and observation windows explicit; do not add incompatible assets.</li>
          <li>Keep service and exchange labels source-attributed, dated and qualified.</li>
          <li>Report the traversal depth, data coverage and missing records; do not imply complete tracing.</li>
          <li>Do not equate a funding relationship with identity, wrongdoing, source of wealth or safety.</li>
        </ul>
        <p>{evidence.scope}</p>
        <p><Link href="/research/bitcoin-block-170" className="text-cyan-300 underline">Historical Bitcoin transaction reference</Link> · <a href="https://ayzo.io/wallet-funding-source-checker/" className="text-cyan-300 underline">AYZO funding source checker</a> · <a href="https://ayzo.io/methodology/" className="text-cyan-300 underline">Evidence methodology</a></p>
      </section>
    </main>
  );
}
