import { shortName } from "@/lib/person-name";

/**
 * A person's name: first and last name only on phones, the whole name from tablet width up.
 * Done with CSS, so the server and the browser render the same thing.
 */
export default function PersonName({ name, fallback = "" }: { name?: string | null; fallback?: string }) {
  const full = (name ?? "").trim().replace(/\s+/g, " ");
  if (!full) return <>{fallback}</>;
  const short = shortName(full);
  if (short === full) return <>{full}</>;
  return (
    <>
      <span className="md:hidden">{short}</span>
      <span className="hidden md:inline">{full}</span>
    </>
  );
}
