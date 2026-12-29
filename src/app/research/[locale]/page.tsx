import { notFound } from "next/navigation";
import LocalizedResearchIndex, { researchMetadata } from "@/components/LocalizedResearchIndex";
import { isResearchLocale, researchLocales } from "@/lib/research/globalLocales";

export const dynamicParams = false;
export function generateStaticParams() {
  return researchLocales.filter(locale => !["en","tr","es"].includes(locale)).map(locale => ({locale}));
}
export async function generateMetadata({params}: {params: Promise<{locale:string}>}) {
  const {locale} = await params;
  if (!isResearchLocale(locale) || locale === "en") notFound();
  return researchMetadata(locale);
}
export default async function ResearchLocalePage({params}: {params: Promise<{locale:string}>}) {
  const {locale} = await params;
  if (!isResearchLocale(locale) || locale === "en") notFound();
  return <LocalizedResearchIndex locale={locale}/>;
}
