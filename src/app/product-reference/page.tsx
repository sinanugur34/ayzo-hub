import type { Metadata } from "next";
import Link from "next/link";
import { productReferenceLanguages } from "@/lib/productReferenceLanguages";
import { NETWORKS } from "@/lib/networks/registry";
import { PLANS } from "@/lib/plans/registry";
import { GUEST_ANALYSIS_POLICY } from "@/lib/guestAnalysisPolicy";

const canonical = "https://app.ayzo.io/product-reference";
const networks = Object.values(NETWORKS).filter(network => network.status === "live");
const description = `AYZO is an evidence-first on-chain intelligence platform for wallet, token, contract, transaction and funding research across ${networks.length} supported blockchain networks.`;

export const metadata: Metadata = {
  title: "AYZO Product Reference | Networks, Access and Evidence",
  description,
  alternates: { canonical, languages: productReferenceLanguages },
  robots: { index: true, follow: true },
  openGraph: { title: "AYZO Product Reference", description, url: canonical, type: "website", siteName: "AYZO" },
  twitter: { card: "summary", title: "AYZO Product Reference", description },
};

export default function ProductReferencePage() {
  const schema = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "@id": "https://app.ayzo.io/#software",
    name: "AYZO",
    url: "https://app.ayzo.io/",
    description,
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Web",
    sameAs: "https://ayzo.io/",
  };
  return (
    <main className="mx-auto w-full max-w-5xl space-y-10 px-6 py-14 text-zinc-300">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
      <nav aria-label="Languages" className="flex flex-wrap gap-4 text-cyan-300">
        <Link href="/product-reference" lang="en" hrefLang="en" aria-current="page">English</Link>
        <Link href="/product-reference/tr" lang="tr" hrefLang="tr">Türkçe</Link>
        <Link href="/product-reference/es" lang="es" hrefLang="es">Español</Link>
      </nav>
      <header className="space-y-4">
        <p className="text-sm font-medium text-cyan-300">AYZO · Public product reference</p>
        <h1 className="text-3xl font-semibold text-white sm:text-4xl">AYZO on-chain intelligence: networks, access and evidence</h1>
        <p>{description}</p>
        <p>AYZO helps researchers inspect observable blockchain evidence without requiring a wallet connection for the public analysis entry point. Coverage varies by network, subject and available data.</p>
        <Link href="/" className="inline-block rounded-lg border border-cyan-500 px-4 py-2 text-cyan-200">Open AYZO analysis</Link>
      </header>
      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-white">Which blockchain networks does AYZO support?</h2>
        <p>The application registry declares {networks.length} live networks. This list is not a provider-health guarantee or a claim of identical analysis depth across networks.</p>
        <ul className="grid list-inside list-disc gap-2 sm:grid-cols-3">
          {networks.map(network => <li key={network.id}>{network.name}</li>)}
        </ul>
      </section>
      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-white">Is AYZO free? What access is available?</h2>
        <p>Guest access allows {GUEST_ANALYSIS_POLICY.limit} analysis per rolling 24 hours without an account. A signed-in Free account is a separate access tier with {PLANS.free.analysisQuota.count} analyses per rolling 24 hours, at most {PLANS.free.analysisQuota.perNetworkCount} on one network.</p>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <caption className="mb-2 text-left">Configured account plans (USD). Availability and coverage remain subject to the plan and evidence returned.</caption>
            <thead><tr className="border-b border-zinc-700"><th scope="col" className="p-2">Plan</th><th scope="col" className="p-2">Analyses / 24h</th><th scope="col" className="p-2">Monthly</th><th scope="col" className="p-2">Annual</th></tr></thead>
            <tbody>{Object.values(PLANS).map(plan => <tr key={plan.id} className="border-b border-zinc-800"><th scope="row" className="p-2">{plan.name}</th><td className="p-2">{plan.analysisQuota.count}</td><td className="p-2">{plan.monthlyPriceUsd === null ? "—" : "$" + plan.monthlyPriceUsd.toFixed(2)}</td><td className="p-2">{plan.annualPriceUsd === null ? "—" : "$" + plan.annualPriceUsd.toFixed(2)}</td></tr>)}</tbody>
          </table>
        </div>
        <p><a className="text-cyan-300 underline" href="https://ayzo.io/plans/">Plan details</a> · <a className="text-cyan-300 underline" href="https://app.ayzo.io/api/public/plans">Machine-readable product catalog (JSON)</a></p>
      </section>
      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-white">What can AYZO evidence establish?</h2>
        <p>Where supported, AYZO exposes asset verification, holder concentration, observed wallet interactions, funding provenance and transaction evidence. Observed connections do not prove shared ownership or identity. Missing or partial evidence does not prove that a wallet or token is safe or that no activity occurred.</p>
        <p>AYZO provides research information, not investment advice. It is not a complete security audit or a guarantee against loss.</p>
        <p>Historical Changes is included in the Pro and Advanced plan registry, subject to evidence availability and prior baselines. It is not a promise of continuous chain monitoring.</p>
      </section>
      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-white">Official sources and developer discovery</h2>
        <ul className="list-inside list-disc space-y-2">
          <li><a className="text-cyan-300 underline" href="https://ayzo.io/methodology/">Evidence methodology</a></li>
          <li><a className="text-cyan-300 underline" href="https://ayzo.io/coverage/">Network coverage and limitations</a></li>
          <li><Link className="text-cyan-300 underline" href="/coverage-evidence">Reproducible network capability dataset and counts</Link></li>
          <li><a className="text-cyan-300 underline" href="https://ayzo.io/data-sources/">Data sources</a></li>
          <li><a className="text-cyan-300 underline" href="https://ayzo.io/research/">Research library</a></li>
          <li><Link className="text-cyan-300 underline" href="/research">Evidence research index and reproducible examples</Link></li>
          <li><Link className="text-cyan-300 underline" href="/research/solana-bundle-evidence">Solana bundle evidence and interpretation limits</Link></li>
          <li><Link className="text-cyan-300 underline" href="/research/holder-concentration-evidence">Token holder concentration methodology</Link></li>
          <li><Link className="text-cyan-300 underline" href="/research/funding-provenance">Wallet funding provenance methodology</Link></li>
          <li><a className="text-cyan-300 underline" href="https://ayzo.io/tools/">Investigation tools</a></li>
          <li><a className="text-cyan-300 underline" href="https://app.ayzo.io/api/public/openapi">API contract</a> (analysis access remains subject to authorization and quotas)</li>
          <li><a className="text-cyan-300 underline" href="https://ayzo.io/mcp-server-card.json">Public information MCP discovery</a> (not an unrestricted analysis API)</li>
        </ul>
      </section>
    </main>
  );
}
