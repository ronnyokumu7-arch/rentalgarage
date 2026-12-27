/**
 * Websites are shown as "www.website.com" everywhere, however they were typed.
 * The server saves them this way too (app/core/standard_text.py); this copy
 * of the rule tidies anything older before it is shown.
 */

// Endings like .co.ke or .or.ke, where the name is the part before them.
const SECOND_LEVEL = new Set([
  "co",
  "or",
  "ac",
  "go",
  "ne",
  "sc",
  "me",
  "info",
  "com",
  "net",
  "org",
  "gov",
  "edu",
  "mobi",
]);

function isBareDomain(host: string): boolean {
  const labels = host.split(".");
  if (labels.length === 2) return true;
  return labels.length === 3 && labels[2].length === 2 && SECOND_LEVEL.has(labels[1]);
}

/** "HTTPS://SavannaWheels.co.ke/" → "www.savannawheels.co.ke". Empty → "". */
export function displayWebsite(value?: string | null): string {
  const raw = (value ?? "").trim();
  if (!raw) return "";
  const text = raw.replace(/^[a-z][a-z0-9+.-]*:\/\//i, "").split("#")[0];
  const cut = text.search(/[/?]/);
  let host = (cut === -1 ? text : text.slice(0, cut))
    .toLowerCase()
    .replace(/:\d+$/, "")
    .replace(/^\.+|\.+$/g, "");
  const rest = cut === -1 ? "" : text.slice(cut);
  if (!host.includes(".") || /\s/.test(raw)) return raw; // not a web address: leave as typed
  if (!host.startsWith("www.") && isBareDomain(host)) host = `www.${host}`;
  const [path, query] = [rest.split("?")[0].replace(/\/+$/, ""), rest.split("?").slice(1).join("?")];
  return host + path + (query ? `?${query}` : "");
}

/** A link that opens the website. */
export function websiteHref(value?: string | null): string {
  const shown = displayWebsite(value);
  return shown ? `https://${shown}` : "";
}
