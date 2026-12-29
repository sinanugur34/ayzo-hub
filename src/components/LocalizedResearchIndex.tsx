import type { Metadata } from "next";
import Link from "next/link";

const slugs = ["bitcoin-block-170","solana-bundle-evidence","holder-concentration-evidence","funding-provenance","developer-history-evidence","cross-chain-evidence"];
const copy = {
  "en": {
    "title": "AYZO evidence research library",
    "description": "Public historical evidence and clearly labeled synthetic methodology examples with source links and machine-readable data.",
    "notice": "Historical references, declared product capabilities and invented methodology examples are distinct. None is an independent accuracy or security benchmark.",
    "read": "Read full article (English)",
    "items": [
      [
        "Bitcoin block 170",
        "Historical transaction reference checked against a public explorer API."
      ],
      [
        "Solana bundle evidence",
        "Synthetic same-slot combinatorics; not a measured detection rate."
      ],
      [
        "Token holder concentration",
        "Synthetic balances and explicit supply denominators."
      ],
      [
        "Wallet funding provenance",
        "Synthetic directed graph and limits of multi-hop attribution."
      ],
      [
        "Developer and contract role history",
        "Synthetic deployment and administrative observations."
      ],
      [
        "Cross-chain message evidence",
        "Synthetic protocol message identifier matching; not live bridge tracing."
      ]
    ]
  },
  "tr": {
    "title": "AYZO kanıt araştırmaları kütüphanesi",
    "description": "Kaynak bağlantıları ve makine tarafından okunabilir veriler içeren tarihî işlem referansı ve açıkça belirtilmiş sentetik yöntem örnekleri.",
    "notice": "Bu sayfa Türkçe araştırma özetleri sunar; tam makaleler İngilizcedir. Tarihî kayıt, beyan edilen ürün kapsamı ve sentetik örnekler farklı kanıt türleridir. Bağımsız doğruluk veya güvenlik ölçümü değildir.",
    "read": "Tam makaleyi oku (İngilizce)",
    "items": [
      [
        "Bitcoin blok 170",
        "Herkese açık bir blok gezgini API'si ile karşılaştırılan tarihî işlem referansı."
      ],
      [
        "Solana bundle kanıtı",
        "Aynı slot için sentetik matematik örnekleri; ölçülmüş tespit oranı değil."
      ],
      [
        "Token sahipliği yoğunluğu",
        "Sentetik bakiyeler ve açıkça tanımlanan arz paydaları."
      ],
      [
        "Cüzdan fonlama kaynağı",
        "Sentetik yönlü grafik ve çok adımlı fon atfının sınırları."
      ],
      [
        "Geliştirici ve kontrat yetki geçmişi",
        "Sentetik kontrat oluşturma ve yönetim yetkisi gözlemleri."
      ],
      [
        "Zincirler arası mesaj kanıtı",
        "Sentetik protokol mesajı eşleştirmesi; canlı köprü takibi değil."
      ]
    ]
  },
  "es": {
    "title": "Biblioteca de investigación de evidencias de AYZO",
    "description": "Referencias históricas y ejemplos metodológicos sintéticos identificados, con fuentes y datos legibles por máquinas.",
    "notice": "Esta página ofrece resúmenes en español; los artículos completos están en inglés. Los registros históricos, la cobertura declarada del producto y los ejemplos sintéticos son distintos. No constituyen una evaluación independiente de precisión o seguridad.",
    "read": "Leer el artículo completo (inglés)",
    "items": [
      [
        "Bloque 170 de Bitcoin",
        "Referencia de una transacción histórica contrastada con la API de un explorador público."
      ],
      [
        "Evidencia de bundles en Solana",
        "Combinatoria sintética del mismo slot; no es una tasa de detección medida."
      ],
      [
        "Concentración de titulares de tokens",
        "Saldos sintéticos y denominadores de oferta explícitos."
      ],
      [
        "Procedencia de fondos de una cartera",
        "Grafo dirigido sintético y límites de la atribución de varios saltos."
      ],
      [
        "Historial de desarrolladores y roles de contratos",
        "Observaciones sintéticas de despliegue y administración."
      ],
      [
        "Evidencia de mensajes entre cadenas",
        "Correlación sintética de identificadores de mensajes; no es seguimiento de puentes en vivo."
      ]
    ]
  }
} as const;
export type ResearchLocale = keyof typeof copy;
export const researchLanguages = { en: "https://app.ayzo.io/research", tr: "https://app.ayzo.io/research/tr", es: "https://app.ayzo.io/research/es", "x-default": "https://app.ayzo.io/research" };
export function researchMetadata(locale: ResearchLocale): Metadata {
  const c = copy[locale];
  return { title: c.title, description: c.description, alternates: { canonical: researchLanguages[locale], languages: researchLanguages }, robots: { index: true, follow: true } };
}
export default function LocalizedResearchIndex({ locale }: { locale: ResearchLocale }) {
  const c = copy[locale];
  return (
    <main lang={locale} className="mx-auto w-full max-w-4xl space-y-6 px-6 py-14 text-zinc-300">
      <nav aria-label="Languages" className="flex flex-wrap gap-4 text-cyan-300"><Link href="/research" hrefLang="en" lang="en">English</Link><Link href="/research/tr" hrefLang="tr" lang="tr">Türkçe</Link><Link href="/research/es" hrefLang="es" lang="es">Español</Link></nav>
      <h1 className="text-3xl font-semibold text-white">{c.title}</h1>
      <p>{c.description}</p><p>{c.notice}</p>
      <ul className="space-y-4">{slugs.map((slug,i) => <li key={slug} className="border-b border-zinc-800 pb-4"><h2 className="font-semibold text-white">{c.items[i][0]}</h2><p>{c.items[i][1]}</p><Link className="text-cyan-300 underline" href={"/research/"+slug} hrefLang="en">{c.read}</Link></li>)}</ul>
      <p><Link className="text-cyan-300 underline" href="/coverage-evidence">Coverage dataset (EN)</Link> · <a className="text-cyan-300 underline" href="https://ayzo.io/research/">AYZO Research</a></p>
    </main>
  );
}
