import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isMethodSlug,isMethodLocale,methodEntries,methodCase,methodGuide,methodPath,methodApiPath,methodAvailableLocales,hasMethodGuide } from "@/lib/research/methodRegistry";
import { researchLocaleNames,researchIndexPath } from "@/lib/research/globalLocales";
export const dynamicParams = false;
const origin = "https://app.ayzo.io";
const labels = {
  en:{method:"Method and evidence",example:"Reproducible example",limits:"Verification and limits",sources:"Technical sources",data:"Machine-readable synthetic example (JSON)",index:"Research library",notice:"Synthetic methodology example, not observed blockchain data or measured AYZO performance. Translated adaptations have not received independent linguistic review."},
  tr:{method:"Yöntem ve kanıt",example:"Tekrar üretilebilir örnek",limits:"Doğrulama ve sınırlar",sources:"Teknik kaynaklar",data:"Makine tarafından okunabilir sentetik örnek (JSON)",index:"Araştırma kütüphanesi",notice:"Sentetik yöntem örneğidir; gözlenen zincir verisi veya ölçülmüş AYZO performansı değildir. Dil uyarlamaları bağımsız dil uzmanı incelemesinden geçmemiştir."},
  es:{method:"Método y evidencia",example:"Ejemplo reproducible",limits:"Verificación y límites",sources:"Fuentes técnicas",data:"Ejemplo sintético legible por máquinas (JSON)",index:"Biblioteca de investigación",notice:"Ejemplo metodológico sintético, no datos observados ni rendimiento medido de AYZO. Las adaptaciones no tienen revisión lingüística independiente."}
};
type Props = {params:Promise<{slug:string;locale:string}>};
export function generateStaticParams(){return methodEntries.map(({slug,locale})=>({slug,locale}));}
async function resolve(params:Props["params"]){const {slug,locale}=await params;if(!isMethodSlug(slug)||!isMethodLocale(locale)||!hasMethodGuide(slug,locale))notFound();return {slug,locale};}
export async function generateMetadata({params}:Props):Promise<Metadata>{const {slug,locale}=await resolve(params);const guide=methodGuide(slug,locale);return {title:guide.title+" | AYZO",description:guide.description,alternates:{canonical:origin+methodPath(slug,locale)},robots:{index:true,follow:true}};}
export default async function MethodPage({params}:Props){
 const {slug,locale}=await resolve(params);
 const guide=methodGuide(slug,locale), data=methodCase(slug), l=labels[locale];
 const canonical=origin+methodPath(slug,locale);
 const schema={"@context":"https://schema.org","@type":"Article",headline:guide.title,description:guide.description,inLanguage:locale,mainEntityOfPage:canonical,author:{"@type":"Organization",name:"AYZO",url:"https://ayzo.io/"},citation:data.sourceRefs.map(s=>s.url),...(locale==="en"?{}:{isBasedOn:origin+methodPath(slug,"en")})};
 return <main lang={locale} className="mx-auto w-full max-w-4xl space-y-8 px-6 py-14 text-zinc-300">
 <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(schema).replace(/</g,"\\u003c")}}/>
 <header className="space-y-3"><p className="text-sm text-cyan-300">AYZO · {l.index}</p><h1 className="text-3xl font-semibold text-white">{guide.title}</h1><p>{guide.description}</p><p>{l.notice}</p></header>
 {(["method","example","limits"] as const).map(key=><section key={key} className="space-y-3"><h2 className="text-xl font-semibold text-white">{l[key]}</h2><p>{guide[key]}</p></section>)}
 <section className="space-y-3"><h2 className="text-xl font-semibold text-white">{l.sources}</h2><ul className="list-disc list-inside">{data.sourceRefs.map(s=><li key={s.url}><a className="text-cyan-300 underline" href={s.url}>{s.title}</a></li>)}</ul><Link href={methodApiPath(slug)} className="text-cyan-300 underline">{l.data}</Link></section>
 <nav className="flex flex-wrap gap-4 text-cyan-300"><Link href={researchIndexPath(locale)}>{l.index}</Link>{methodAvailableLocales(slug).map(code=><Link key={code} href={methodPath(slug,code)} lang={code} hrefLang={code} aria-current={locale===code?"page":undefined}>{researchLocaleNames[code]}</Link>)}</nav>
 </main>;
}
