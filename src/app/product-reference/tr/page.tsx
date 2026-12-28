import LocalizedProductReference, { localizedReferenceMetadata } from "@/components/LocalizedProductReference";

export const metadata = localizedReferenceMetadata("tr");

export default function Page() {
  return <LocalizedProductReference locale="tr" />;
}
