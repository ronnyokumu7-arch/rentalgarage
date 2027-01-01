// src/app/car/[code]/page.tsx
// A shared car's public page (no sign-in). See components/car-share/SharedCarPage.
import SharedCarPage from "@/components/car-share/SharedCarPage";

export default function SharedCarRoute({ params }: { params: { code: string } }) {
  return <SharedCarPage code={params.code} />;
}
