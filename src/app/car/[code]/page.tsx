// src/app/car/[code]/page.tsx
// A shared car's public page (no sign-in). See components/car-share/SharedCarPage.
import SharedCarPage from "@/components/car-share/SharedCarPage";

// ?c=<catalogue code>: opened from the agency's catalogue, so offer a way back.
const CODE = /^[A-Za-z0-9_-]{12,32}$/;

export default function SharedCarRoute({
  params,
  searchParams,
}: {
  params: { code: string };
  searchParams: { c?: string };
}) {
  const from = typeof searchParams.c === "string" && CODE.test(searchParams.c) ? searchParams.c : undefined;
  return <SharedCarPage code={params.code} catalogueCode={from} />;
}
