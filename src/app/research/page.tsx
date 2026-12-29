import LocalizedResearchIndex, { researchMetadata } from "@/components/LocalizedResearchIndex";
export const metadata = researchMetadata("en");
export default function ResearchIndex() { return <LocalizedResearchIndex locale="en" />; }
