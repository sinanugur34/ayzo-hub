import type { Metadata } from "next";
import Link from "next/link";
import evidence from "@/lib/research/holder-concentration-evidence.json";

const canonical = "https://app.ayzo.io/research/holder-concentration-evidence";
const title = "Token holder concentration: supply and account-level evidence | AYZO";
const description = "A reproducible example explaining top-account concentration, supply denominators and the limits of wallet ownership inference.";
export const metadata: Metadata = {
  title, description, alternates: { canonical },
  robots: { index: true, follow: true },
  openGraph: { title, description, url: canonical, type: "article" },
};

const supply = BigInt(evidence.rawSupply);
const observed = evidence.observedAccounts.reduce((sum, account) => sum + BigInt(account.rawBalance), 0n);
const units = (raw: bigint) => (raw / 10n ** BigInt(evidence.decimals)).toString();
const percent = (amount: bigint, denominator: bigint) => {
  const hundredths = amount * 10000n / denominator;
  return (hundredths / 100n).toString() + "." + (hundredths % 100n).toString().padStart(2, "0") + "%";
};

export default function HolderConcentrationEvidencePage() {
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
        <p className="text-sm font-medium text-cyan-300">AYZO · Research methodology · Token distribution</p>
        <h1 className="text-3xl font-semibold text-white sm:text-4xl">How should token holder concentration be calculated?</h1>
        <p>Report the sum of the selected account balances divided by a clearly defined supply denominator at a compatible observation time. The percentage measures balances within that scope, not necessarily unique people, economic control, or circulating supply.</p>
      </header>
      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-white">What the network interfaces provide</h2>
        <p>Solana exposes up to twenty large token accounts through getTokenLargestAccounts and the mint supply through getTokenSupply. Token accounts are not a deduplicated census of beneficial owners. ERC-20 specifies totalSupply and balanceOf, but does not provide an enumeration of every holder through those functions.</p>
        <p>As documented by Solana, its public cluster RPC endpoints disable getTokenLargestAccounts; a supporting RPC provider or local validator is needed. A provider rejection is missing data, not evidence of no holders. Do not retry indefinitely on a method that the endpoint disables.</p>
        <p>Preserve the chain, asset identifier, raw units, decimals, commitment or block reference, and observation time. Separate total supply from circulating-supply estimates and document any exclusions. If the observations cannot be aligned, report that limitation rather than a precise-looking percentage.</p>
        <p>Primary references: {evidence.sourceReferences.map(source => <span key={source.url}><a className="text-cyan-300 underline" href={source.url}>{source.title}</a>{" · "}</span>)}</p>
      </section>
      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-white">Reproducible denominator example</h2>
        <p>In this invented example the total supply is {units(supply)} tokens, of which the three observed accounts hold {units(observed)}. All values use the same raw-unit scale.</p>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <caption className="mb-2 text-left">Synthetic balances — not an actual token or measured wallet sample.</caption>
            <thead><tr className="border-b border-zinc-700"><th scope="col" className="p-2">Account label</th><th scope="col" className="p-2">Token balance</th><th scope="col" className="p-2">Share of total supply</th><th scope="col" className="p-2">Share of observed subset</th></tr></thead>
            <tbody>{evidence.observedAccounts.map(account => <tr key={account.label} className="border-b border-zinc-800"><th scope="row" className="p-2">{account.label}</th><td className="p-2">{units(BigInt(account.rawBalance))}</td><td className="p-2">{percent(BigInt(account.rawBalance), supply)}</td><td className="p-2">{percent(BigInt(account.rawBalance), observed)}</td></tr>)}
            <tr><th scope="row" className="p-2">Observed total</th><td className="p-2">{units(observed)}</td><td className="p-2">{percent(observed, supply)}</td><td className="p-2">{percent(observed, observed)}</td></tr></tbody>
          </table>
        </div>
        <p>The observed balances represent {percent(observed, supply)} of total supply. Normalizing only these balances produces {percent(observed, observed)}, which describes the observed subset, not the full distribution. The remaining {units(supply - observed)} tokens have no account-level breakdown in this example.</p>
        <p><a className="text-cyan-300 underline" href="/api/public/research/holder-concentration-evidence">Read the exact integer inputs (JSON)</a>. Percentages are truncated to two decimal places using integer arithmetic.</p>
      </section>
      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-white">Interpretation and verification checklist</h2>
        <ul className="list-disc list-inside space-y-2">
          <li>Deduplicate account identifiers and reject negative amounts, zero denominators and inconsistent units.</li>
          <li>Report the requested and returned account count and the supply basis; do not silently treat a truncated list as a full census.</li>
          <li>Keep account-level and authority-level aggregation separate. An authority field does not prove real-world beneficial ownership.</li>
          <li>Keep exchange, pool, vault, burn and other classifications source-attributed; do not automatically exclude balances or infer that they are inaccessible.</li>
          <li>Report missing or stale data explicitly. Concentration alone does not establish safety, manipulation or intent.</li>
        </ul>
        <p>{evidence.scope}</p>
        <p><a className="text-cyan-300 underline" href="https://ayzo.io/token-holder-concentration-checker/">AYZO holder concentration checker</a> · <a className="text-cyan-300 underline" href="https://ayzo.io/methodology/">Evidence methodology</a> · <Link className="text-cyan-300 underline" href="/coverage-evidence">Declared capability dataset</Link></p>
      </section>
    </main>
  );
}
