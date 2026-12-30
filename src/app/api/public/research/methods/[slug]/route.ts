import { isMethodSlug,methodSlugs,methodCase } from "@/lib/research/methodRegistry";
export const dynamic = "force-static";
export const dynamicParams = false;
export function generateStaticParams(){return methodSlugs.map(slug=>({slug}));}
export async function GET(_request:Request,{params}:{params:Promise<{slug:string}>}){
 const {slug}=await params;
 if(!isMethodSlug(slug)) return Response.json({error:"Not found"},{status:404});
 return Response.json(methodCase(slug),{headers:{"Cache-Control":"public, max-age=60, s-maxage=60, stale-while-revalidate=300"}});
}
