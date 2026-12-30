import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import guides from "@/lib/research/localized-guides.json";
import { researchSlugs, type ResearchSlug } from "@/lib/research/globalLocales";
import bitcoin from "@/lib/research/bitcoin-block-170.json";
import solana from "@/lib/research/solana-bundle-evidence.json";
import holders from "@/lib/research/holder-concentration-evidence.json";
import funding from "@/lib/research/funding-provenance.json";
import roles from "@/lib/research/role-and-bridge-evidence.json";

export type GuideLocale = keyof typeof guides;
const origin = "https://app.ayzo.io";
const sources = {
  "bitcoin-block-170": bitcoin.sourceUrls.map(url => ({title:url,url})),
  "solana-bundle-evidence": solana.sourceReferences,
  "holder-concentration-evidence": holders.sourceReferences,
  "funding-provenance": funding.sources,
  "developer-history-evidence": roles.developer.sources,
  "cross-chain-evidence": roles.bridge.sources,
};
export function guideMetadata(locale: GuideLocale, slug: string): Metadata {
  if (!researchSlugs.some(s => s === slug)) notFound();
  const article = guides[locale].articles[slug as ResearchSlug];
  return { title: article.title + " | AYZO", description: article.description, alternates: { canonical: origin + "/research/" + locale + "/" + slug }, robots: {index:true,follow:true} };
}
export default function LocalizedResearchGuide({locale,slug}:{locale:GuideLocale;slug:string}) {
  if (!researchSlugs.some(s => s === slug)) notFound();
  const key = slug as ResearchSlug;
  const {labels,articles} = guides[locale];
  const article = articles[key];
  const canonical = origin + "/research/" + locale + "/" + key;
  const fixture = key === "developer-history-evidence" || key === "cross-chain-evidence" ? "role-and-bridge-evidence" : key;
  const schema = {"@context":"https://schema.org","@type":"Article",headline:article.title,description:article.description,inLanguage:locale,mainEntityOfPage:canonical,author:{"@type":"Organization",name:"AYZO",url:"https://ayzo.io/"},isBasedOn:origin+"/research/"+key,citation:sources[key].map(s=>s.url)};
  return <main lang={locale} className="mx-auto w-full max-w-4xl space-y-8 px-6 py-14 text-zinc-300">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(schema).replace(/</g,"\\u003c")}}/>
    <header className="space-y-3"><p className="text-sm text-cyan-300">AYZO · {labels.index}</p><h1 className="text-3xl font-semibold text-white">{article.title}</h1><p>{article.description}</p><p className="text-sm">{labels.notice}</p></header>
    {(["method","example","limits"] as const).map(section=><section key={section} className="space-y-3"><h2 className="text-xl font-semibold text-white">{labels[section]}</h2>{article[section].map((p,i)=><p key={i}>{p}</p>)}</section>)}
    <section className="space-y-3"><h2 className="text-xl font-semibold text-white">{labels.sources}</h2><ul className="list-inside list-disc break-all">{sources[key].map(s=><li key={s.url}><a className="text-cyan-300 underline" href={s.url}>{s.title}</a></li>)}</ul><p><a className="text-cyan-300 underline" href={"/api/public/research/"+fixture}>{labels.data}</a></p></section>
    <nav className="flex flex-wrap gap-4"><Link href={"/research/"+locale} className="text-cyan-300 underline">{labels.index}</Link><Link href={"/research/"+key} hrefLang="en" className="text-cyan-300 underline">{labels.english}</Link></nav>
  </main>;
}
