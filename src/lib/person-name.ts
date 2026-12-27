/**
 * People's names on phones: two names only (first and last), however many were saved.
 * "John Kamau Otieno" → "John Otieno". The whole name still shows on bigger screens,
 * in documents (contracts, invoices) and in "Full name" fields.
 * The server saves names as John Doe (app/core/standard_text.py).
 */
export function shortName(name?: string | null): string {
  const names = (name ?? "").trim().split(/\s+/).filter(Boolean);
  return names.length > 2 ? `${names[0]} ${names[names.length - 1]}` : names.join(" ");
}
