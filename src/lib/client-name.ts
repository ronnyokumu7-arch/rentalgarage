import { shortName } from "@/lib/person-name";

export function normalizePersonName(name: string): string {
  return name
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleLowerCase()
    .replace(
      /(^|[\s'-])(\p{L})/gu,
      (_, separator: string, letter: string) => `${separator}${letter.toLocaleUpperCase()}`
    );
}

/** Two names only, first and last (see shortName), tidied to John Doe. */
export function getClientDisplayName(name?: string | null): string {
  return shortName(normalizePersonName(name ?? ""));
}
