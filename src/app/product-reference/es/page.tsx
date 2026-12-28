import LocalizedProductReference, { localizedReferenceMetadata } from "@/components/LocalizedProductReference";

export const metadata = localizedReferenceMetadata("es");

export default function Page() {
  return <LocalizedProductReference locale="es" />;
}
