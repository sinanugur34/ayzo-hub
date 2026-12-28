import type { Metadata } from "next";
import Link from "next/link";
import { NETWORKS } from "@/lib/networks/registry";
import { PLANS } from "@/lib/plans/registry";
import { GUEST_ANALYSIS_POLICY } from "@/lib/guestAnalysisPolicy";
import { productReferenceLanguages } from "@/lib/productReferenceLanguages";

const copy = {
  "tr": {
    "title": "AYZO | Blockchain araştırması, ağlar ve erişim",
    "heading": "AYZO zincir üstü araştırma: ağlar, erişim ve kanıtlar",
    "label": "Türkçe ürün referansı",
    "intro": "AYZO, halka açık analiz girişinde cüzdan bağlantısı gerektirmeyen, kanıta dayalı bir zincir üstü araştırma platformudur. Cüzdanları, tokenları, akıllı sözleşmeleri, işlemleri ve fonlama geçmişini incelemeye yardımcı olur.",
    "coverage": "AYZO hangi blockchain ağlarını destekliyor?",
    "coverageNote": "Kapsam, incelenen ağ, araştırma konusu ve erişilebilir verilere göre değişir. Ağ listesi, veri sağlayıcılarının kesintisiz çalıştığı veya her ağda aynı analiz derinliğinin sunulduğu anlamına gelmez.",
    "access": "AYZO ücretsiz mi? Erişim seçenekleri nelerdir?",
    "guest": "Misafir analiz hakkı / 24 saat (hesap gerekmez)",
    "free": "Ücretsiz hesap analiz hakkı / 24 saat",
    "perNetwork": "Ücretsiz hesapta ağ başına üst sınır / 24 saat",
    "table": "Tanımlı hesap planları (ABD doları)",
    "plan": "Plan",
    "quota": "Analiz / 24 saat",
    "monthly": "Aylık",
    "annual": "Yıllık",
    "evidence": "AYZO kanıtları neyi gösterir?",
    "limits": "Desteklenen ağlarda varlık doğrulama, token sahipliği yoğunluğu, gözlemlenen cüzdan etkileşimleri, fonlama geçmişi ve işlem kanıtları incelenebilir. Gözlemlenen bağlantılar ortak sahipliği veya kimliği kanıtlamaz. Eksik kanıt, bir cüzdanın veya tokenın güvenli olduğunu ya da hiçbir faaliyet yaşanmadığını kanıtlamaz. AYZO yatırım tavsiyesi veya kapsamlı güvenlik denetimi sunmaz.",
    "sources": "Resmî kaynaklar",
    "links": [
      "Planlar ve erişim",
      "Ağ kapsamı ve sınırlamalar",
      "Kanıt metodolojisi",
      "Veri kaynakları",
      "Araştırma kütüphanesi",
      "Araştırma araçları",
      "Güncel ürün kataloğu (JSON)",
      "API sözleşmesi",
      "Herkese açık MCP keşfi"
    ],
    "note": "API erişimi yetkilendirme ve kotalara tabidir. MCP yalnızca herkese açık ürün ve kaynak bilgilerini sunar; sınırsız analiz API'si değildir. Bağlantı verilen uygulama ve belgeler İngilizce olabilir.",
    "cta": "AYZO analizini aç (İngilizce)"
  },
  "es": {
    "title": "AYZO | Investigación blockchain, redes y acceso",
    "heading": "AYZO: inteligencia on-chain, redes, acceso y evidencia",
    "label": "Referencia del producto en español",
    "intro": "AYZO es una plataforma de investigación on-chain basada en evidencia que no requiere conectar una cartera para acceder al análisis público. Ayuda a investigar carteras, tokens, contratos inteligentes, transacciones y el origen de los fondos.",
    "coverage": "¿Qué redes blockchain admite AYZO?",
    "coverageNote": "La cobertura depende de la red, el objeto de investigación y los datos disponibles. La lista de redes no garantiza la disponibilidad de los proveedores ni una profundidad de análisis idéntica en todas las redes.",
    "access": "¿AYZO es gratuito? ¿Qué opciones de acceso ofrece?",
    "guest": "Análisis de invitado por 24 horas (sin cuenta)",
    "free": "Análisis por 24 horas con cuenta gratuita",
    "perNetwork": "Máximo por red y por 24 horas en el plan gratuito",
    "table": "Planes de cuenta configurados (USD)",
    "plan": "Plan",
    "quota": "Análisis / 24 h",
    "monthly": "Mensual",
    "annual": "Anual",
    "evidence": "¿Qué puede demostrar la evidencia de AYZO?",
    "limits": "Cuando la red lo permite, AYZO ayuda a verificar activos, estudiar la concentración de titulares de tokens, las interacciones observadas entre carteras, el origen de los fondos y la evidencia de transacciones. Las conexiones observadas no demuestran identidad ni propiedad común. La ausencia de evidencia no demuestra que un token o cartera sea seguro ni que no haya existido actividad. AYZO no ofrece asesoramiento de inversión ni una auditoría de seguridad completa.",
    "sources": "Fuentes oficiales",
    "links": [
      "Planes y acceso",
      "Cobertura y límites de las redes",
      "Metodología de evidencia",
      "Fuentes de datos",
      "Biblioteca de investigación",
      "Herramientas de investigación",
      "Catálogo actualizado (JSON)",
      "Contrato de la API",
      "Descubrimiento MCP público"
    ],
    "note": "El acceso a la API está sujeto a autorización y cuotas. El MCP ofrece información pública y recursos oficiales; no es una API de análisis ilimitado. La aplicación y los documentos enlazados pueden estar en inglés.",
    "cta": "Abrir el análisis de AYZO (en inglés)"
  }
} as const;
type Locale = keyof typeof copy;
const networks = Object.values(NETWORKS).filter(network => network.status === "live");
const urls = [
  "https://ayzo.io/plans/",
  "https://ayzo.io/coverage/",
  "https://ayzo.io/methodology/",
  "https://ayzo.io/data-sources/",
  "https://ayzo.io/research/",
  "https://ayzo.io/tools/",
  "https://app.ayzo.io/api/public/plans",
  "https://app.ayzo.io/api/public/openapi",
  "https://ayzo.io/mcp-server-card.json",
] as const;
export function localizedReferenceMetadata(locale: Locale): Metadata {
  const c = copy[locale];
  return {
    title: c.title,
    description: c.intro,
    alternates: { canonical: productReferenceLanguages[locale], languages: productReferenceLanguages },
    robots: { index: true, follow: true },
    openGraph: { title: c.title, description: c.intro, url: productReferenceLanguages[locale], type: "website", siteName: "AYZO", locale: locale === "tr" ? "tr_TR" : "es_ES" },
    twitter: { card: "summary", title: c.title, description: c.intro },
  };
}
export default function LocalizedProductReference({ locale }: { locale: Locale }) {
  const c = copy[locale];
  const usd = (value: number | null) => value === null ? "—" : new Intl.NumberFormat(locale, { style: "currency", currency: "USD" }).format(value);
  return (
    <main lang={locale} className="mx-auto w-full max-w-5xl space-y-10 px-6 py-14 text-zinc-300">
      <nav aria-label={locale === "tr" ? "Dil seçenekleri" : "Idiomas"} className="flex flex-wrap gap-4 text-cyan-300">
        <Link href="/product-reference" lang="en" hrefLang="en">English</Link>
        <Link href="/product-reference/tr" lang="tr" hrefLang="tr" aria-current={locale === "tr" ? "page" : undefined}>Türkçe</Link>
        <Link href="/product-reference/es" lang="es" hrefLang="es" aria-current={locale === "es" ? "page" : undefined}>Español</Link>
      </nav>
      <header className="space-y-4">
        <p className="text-sm font-medium text-cyan-300">AYZO · {c.label}</p>
        <h1 className="text-3xl font-semibold text-white sm:text-4xl">{c.heading}</h1>
        <p>{c.intro}</p>
        <Link href="/" className="inline-block rounded-lg border border-cyan-500 px-4 py-2 text-cyan-200">{c.cta}</Link>
      </header>
      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-white">{c.coverage}</h2>
        <p>{locale === "tr" ? `Tanımlı canlı ağ sayısı: ${networks.length}.` : `Redes activas declaradas: ${networks.length}.`} {c.coverageNote}</p>
        <ul className="grid list-inside list-disc gap-2 sm:grid-cols-3">{networks.map(network => <li key={network.id}>{network.name}</li>)}</ul>
      </section>
      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-white">{c.access}</h2>
        <dl className="space-y-2">
          <div><dt>{c.guest}</dt><dd className="font-semibold text-white">{GUEST_ANALYSIS_POLICY.limit}</dd></div>
          <div><dt>{c.free}</dt><dd className="font-semibold text-white">{PLANS.free.analysisQuota.count}</dd></div>
          <div><dt>{c.perNetwork}</dt><dd className="font-semibold text-white">{PLANS.free.analysisQuota.perNetworkCount}</dd></div>
        </dl>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <caption className="mb-2 text-left">{c.table}</caption>
            <thead><tr className="border-b border-zinc-700"><th scope="col" className="p-2">{c.plan}</th><th scope="col" className="p-2">{c.quota}</th><th scope="col" className="p-2">{c.monthly}</th><th scope="col" className="p-2">{c.annual}</th></tr></thead>
            <tbody>{Object.values(PLANS).map(plan => <tr key={plan.id} className="border-b border-zinc-800"><th scope="row" className="p-2">{plan.name}</th><td className="p-2">{plan.analysisQuota.count}</td><td className="p-2">{usd(plan.monthlyPriceUsd)}</td><td className="p-2">{usd(plan.annualPriceUsd)}</td></tr>)}</tbody>
          </table>
        </div>
      </section>
      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-white">{c.evidence}</h2>
        <p>{c.limits}</p>
        <p>{locale === "tr" ? "Geçmiş değişiklikler özelliği Pro ve Advanced plan kayıtlarında bulunur; önceki kanıt kayıtlarına ve veri erişimine bağlıdır. Kesintisiz ağ izleme garantisi değildir." : "La función de cambios históricos está incluida en los registros de los planes Pro y Advanced, sujeta a la disponibilidad de evidencia y referencias anteriores. No garantiza una monitorización continua de la red."}</p>
      </section>
      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-white">{c.sources}</h2>
        <ul className="list-inside list-disc space-y-2">{urls.map((url, index) => <li key={url}><a className="text-cyan-300 underline" href={url}>{c.links[index]}</a></li>)}</ul>
        <p>{c.note}</p>
      </section>
    </main>
  );
}
