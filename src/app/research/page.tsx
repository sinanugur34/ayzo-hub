import type { Metadata } from "next";
import Link from "next/link";

const canonical = "https://app.ayzo.io/research";
export const metadata: Metadata = {
  title: "AYZO Research | Blockchain evidence and reproducible methods",
  description: "Public historical evidence and clearly labeled synthetic methodology examples with source links and machine-readable data.",
  alternates: { canonical }, robots: { index: true, follow: true },
};
const studies = [
  ["bitcoin-block-170", "Bitcoin block 170", "Historical transaction reference checked against a public explorer API."],
  ["solana-bundle-evidence", "Solana bundle evidence", "Synthetic same-slot combinatorics; not a measured detection rate."],
  ["holder-concentration-evidence", "Token holder concentration", "Synthetic balances and explicit supply denominators."],
  ["funding-provenance", "Wallet funding provenance", "Synthetic directed graph and limits of multi-hop attribution."],
  ["developer-history-evidence", "Developer and contract role history", "Synthetic deployment and administrative observations."],
  ["cross-chain-evidence", "Cross-chain message evidence", "Synthetic protocol message identifier matching; not live bridge tracing."],
];
export default function ResearchIndex() {
  return (
    <main className="mx-auto w-full max-w-4xl space-y-6 px-6 py-14 text-zinc-300">
      <h1 className="text-3xl font-semibold text-white">AYZO evidence research library</h1>
      <p>First-party educational analysis with explicit evidence types. Historical references, declared product capabilities and invented methodology examples are distinct. None is an independent accuracy or security benchmark.</p>
      <ul className="space-y-4">{studies.map(([slug,title,description]) => <li key={slug} className="border-b border-zinc-800 pb-4"><Link className="font-semibold text-cyan-300 underline" href={"/research/"+slug}>{title}</Link><p>{description}</p></li>)}</ul>
      <p><Link className="text-cyan-300 underline" href="/coverage-evidence">Public capability dataset</Link> · <a className="text-cyan-300 underline" href="https://ayzo.io/research/">Marketing research library</a></p>
    </main>
  );
}
