import type { Metadata } from "next";
import Link from "next/link";
import { buildCoverageEvidence } from "@/lib/coverageEvidence";

const canonical = "https://app.ayzo.io/coverage-evidence";
const title = "AYZO Network Capability Evidence | Public Coverage Dataset";
const description = "Reproducible counts of declared AYZO network capabilities, with source data and explicit interpretation limits.";
export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical },
  robots: { index: true, follow: true },
  openGraph: { title, description, url: canonical, type: "website" },
};

export default function CoverageEvidencePage() {
  const report = buildCoverageEvidence();
  const datasetUrl = "https://app.ayzo.io/api/public/coverage";
  const schema = {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: "AYZO declared network capability coverage",
    description: report.scope,
    url: canonical,
    creator: { "@type": "Organization", name: "AYZO", url: "https://ayzo.io/" },
    isBasedOn: report.source,
    distribution: { "@type": "DataDownload", encodingFormat: "application/json", contentUrl: datasetUrl },
  };
  return (
    <main className="mx-auto w-full max-w-5xl space-y-8 px-6 py-14 text-zinc-300">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
      <header className="space-y-4">
        <p className="text-sm font-medium text-cyan-300">AYZO · Coverage evidence</p>
        <h1 className="text-3xl font-semibold text-white sm:text-4xl">Which network capabilities does AYZO declare?</h1>
        <p>AYZO declares {report.liveNetworkCount} live blockchain networks. Network coverage is not uniform: the table counts the networks explicitly assigned each capability in the public product registry.</p>
        <p>{report.scope}</p>
        <p><a href={datasetUrl} className="text-cyan-300 underline">Read the machine-readable dataset (JSON)</a> · <a href={report.source} className="text-cyan-300 underline">Verify against the original public catalog</a></p>
      </header>
      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-white">Declared capability counts</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <caption className="mb-2 text-left">One network may have several capabilities. Counts must not be added to estimate total networks.</caption>
            <thead><tr className="border-b border-zinc-700"><th scope="col" className="p-2">Capability</th><th scope="col" className="p-2">Declared networks</th><th scope="col" className="p-2">Share of live registry</th></tr></thead>
            <tbody>{report.capabilities.map(capability => <tr key={capability.id} className="border-b border-zinc-800"><th scope="row" className="p-2">{capability.label}</th><td className="p-2">{capability.networkCount} / {report.liveNetworkCount}</td><td className="p-2">{report.liveNetworkCount ? (100 * capability.networkCount / report.liveNetworkCount).toFixed(1) : "0.0"}%</td></tr>)}</tbody>
          </table>
        </div>
      </section>
      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-white">How to reproduce the counts</h2>
        <p>Read the liveNetworks array in the source catalog. Count each distinct network ID once per exact capability ID, using the complete live network list as denominator. This report and the source catalog derive from the same registry in the deployed application.</p>
        <p>Funding intelligence and funding provenance are separate registry labels. A zero count for a label is not proof that related product functionality is absent. Account-level features and plan entitlements are separate from network capability declarations.</p>
      </section>
      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-white">Network-level evidence matrix</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead><tr className="border-b border-zinc-700"><th scope="col" className="p-2">Network</th><th scope="col" className="p-2">Family</th><th scope="col" className="p-2">Declared capability IDs</th></tr></thead>
            <tbody>{report.networks.map(network => <tr key={network.id} className="border-b border-zinc-800"><th scope="row" className="p-2">{network.name}</th><td className="p-2">{network.family}</td><td className="p-2">{network.capabilities.join(", ")}</td></tr>)}</tbody>
          </table>
        </div>
      </section>
      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-white">Interpretation and limitations</h2>
        <p><Link href="/research/bitcoin-block-170" className="text-cyan-300 underline">Historical Bitcoin transaction case: evidence versus inference</Link></p>
        <p>This is a first-party product coverage dataset, not independent validation of AYZO accuracy or a measured on-chain benchmark. It does not establish wallet ownership, identity, safety, completeness of evidence or provider uptime. No wallet addresses or private analysis data are included.</p>
        <p><Link href="/product-reference" className="text-cyan-300 underline">Product reference and access limits</Link> · <a href="https://ayzo.io/methodology/" className="text-cyan-300 underline">Evidence methodology</a> · <a href="https://ayzo.io/research/" className="text-cyan-300 underline">Research library</a></p>
      </section>
    </main>
  );
}
