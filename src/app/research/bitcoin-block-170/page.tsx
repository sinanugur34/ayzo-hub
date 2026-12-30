import type { Metadata } from "next";
import Link from "next/link";
import evidence from "@/lib/research/bitcoin-block-170.json";

const canonical = "https://app.ayzo.io/research/bitcoin-block-170";
const title = "Bitcoin block 170: separating transaction evidence from inference | AYZO";
const description = "A reproducible historical Bitcoin transaction case: 50 BTC input, two outputs, zero fee, and the limits of ownership inference.";
export const metadata: Metadata = {
  title, description, alternates: { canonical },
  robots: { index: true, follow: true },
  openGraph: { title, description, url: canonical, type: "article" },
};

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
const btc = (sats: number) => (sats / 100_000_000).toFixed(8);
export default function BitcoinEvidenceCase() {
  const input = sum(evidence.inputsSats);
  const output = sum(evidence.outputsSats);
  const fee = input - output;
  const schema = {
    "@context": "https://schema.org", "@type": "Article",
    headline: title, description, mainEntityOfPage: canonical,
    author: { "@type": "Organization", name: "AYZO", url: "https://ayzo.io/" },
    publisher: { "@type": "Organization", name: "AYZO", url: "https://ayzo.io/" },
    citation: evidence.sourceUrls,
  };
  return (
    <main className="mx-auto w-full max-w-4xl space-y-8 px-6 py-14 text-zinc-300">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
      <header className="space-y-3">
        <p className="text-sm font-medium text-cyan-300">AYZO · Public evidence case 001 · Historical transaction</p>
        <h1 className="text-3xl font-semibold text-white sm:text-4xl">Bitcoin block 170: what transaction evidence can and cannot prove</h1>
        <p>This case uses a public historical Bitcoin transaction to demonstrate why a total input amount is not necessarily a payment amount. It is an educational analysis of published ledger data, not a live AYZO analysis result.</p>
      </header>
      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-white">Observed transaction reference</h2>
        <p>Bitcoin mainnet · Block {evidence.blockHeight} · {evidence.blockDateUtc} UTC</p>
        <p className="break-all">Transaction ID: <code>{evidence.txid}</code></p>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <caption className="mb-2 text-left">Amounts checked against the Mempool.space API; calculations in integer satoshis.</caption>
            <thead><tr className="border-b border-zinc-700"><th scope="col" className="p-2">Field</th><th scope="col" className="p-2">Satoshis</th><th scope="col" className="p-2">BTC</th></tr></thead>
            <tbody>
              {evidence.inputsSats.map((value, i) => <tr key={"in"+i}><th scope="row" className="p-2">Input {i}</th><td className="p-2">{value}</td><td className="p-2">{btc(value)}</td></tr>)}
              {evidence.outputsSats.map((value, i) => <tr key={"out"+i}><th scope="row" className="p-2">Output {i}</th><td className="p-2">{value}</td><td className="p-2">{btc(value)}</td></tr>)}
              <tr className="border-t border-zinc-700"><th scope="row" className="p-2">Calculated fee</th><td className="p-2">{fee}</td><td className="p-2">{btc(fee)}</td></tr>
            </tbody>
          </table>
        </div>
        <p>Input total: {btc(input)} BTC. Output total: {btc(output)} BTC. Their difference is {btc(fee)} BTC, matching the fee verified against the Mempool.space API.</p>
      </section>
      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-white">Evidence versus interpretation</h2>
        <p>The smaller output represents {100 * evidence.outputsSats[0] / output}% of output value and the larger output {100 * evidence.outputsSats[1] / output}%. Treating the full input as the smaller output payment would overstate that output by a factor of {input / evidence.outputsSats[0]}. Neither total input nor output size alone identifies the economic recipient.</p>
        <p>A change-output interpretation requires context beyond size alone. A ledger record can establish the values and spending conditions recorded on-chain, not automatically the real-world identity of a key controller or the purpose of a transfer. This case makes no ownership or safety determination.</p>
      </section>
      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-white">Reproduce the calculation</h2>
        <p>Open the Mempool.space transaction record, compare the previous output values spent by the input and the two output values, and subtract total outputs from total inputs. Use satoshis to avoid floating-point rounding. The public JSON reference contains the exact values used here.</p>
        <p><a className="text-cyan-300 underline" href="/api/public/research/bitcoin-block-170">Download machine-readable reference (JSON)</a></p>
        <ol className="list-decimal list-inside space-y-2">
          <li><a className="text-cyan-300 underline" href={evidence.sourceUrls[0]}>Mempool.space transaction record</a></li>
          <li><a className="text-cyan-300 underline" href={evidence.sourceUrls[1]}>Blockchain.com transaction record</a></li>
          <li><a className="text-cyan-300 underline" href={evidence.sourceUrls[2]}>Bitcoin developer guide: transaction model</a></li>
        </ol>
      </section>
      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-white">Limitations</h2>
        <p>{evidence.scope} The automated reference check uses Mempool.space only. The Blockchain.com link is an additional lookup, not a second verified data source. Explorer API agreement is not independent full-node verification. One historical example does not measure detection accuracy, current fees or network-wide behavior.</p>
        <p><Link href="/coverage-evidence" className="text-cyan-300 underline">AYZO capability dataset</Link> · <a href="https://ayzo.io/methodology/" className="text-cyan-300 underline">Evidence methodology</a></p>
      </section>
    </main>
  );
}
