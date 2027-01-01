// src/app/catalogue/[code]/page.tsx
// An agency's shared catalogue (no sign-in). See components/car-share/CataloguePage.
import CataloguePage from "@/components/car-share/CataloguePage";

export default function CatalogueRoute({ params }: { params: { code: string } }) {
  return <CataloguePage code={params.code} />;
}
