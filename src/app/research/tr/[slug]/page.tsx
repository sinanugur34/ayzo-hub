import LocalizedResearchGuide, { guideMetadata } from "@/components/LocalizedResearchGuide";
import { researchSlugs } from "@/lib/research/globalLocales";
export const dynamicParams = false;
export function generateStaticParams() { return researchSlugs.map(slug=>({slug})); }
export async function generateMetadata({params}:{params:Promise<{slug:string}>}) {return guideMetadata("tr",(await params).slug);}
export default async function ResearchGuide({params}:{params:Promise<{slug:string}>}) {return <LocalizedResearchGuide locale="tr" slug={(await params).slug}/>;}
