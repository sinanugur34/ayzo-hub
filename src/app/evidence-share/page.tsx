import type { Metadata } from "next";
import SharedEvidenceViewer from "@/components/SharedEvidenceViewer";

export const metadata: Metadata = {
  title: "Shared evidence | AYZO",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};
export default function EvidenceSharePage() { return <SharedEvidenceViewer />; }
