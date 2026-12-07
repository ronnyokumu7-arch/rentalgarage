function buildCurrentOriginUrl(path: string, fallbackUrl?: string): string {
  if (typeof window === "undefined") {
    return fallbackUrl ?? path;
  }

  const resolved = new URL(path, window.location.origin);
  return `${window.location.origin}${resolved.pathname}${resolved.search}${resolved.hash}`;
}

export function getInvoiceShareUrl(token: string, fallbackUrl?: string): string {
  return buildCurrentOriginUrl(`/invoice/${encodeURIComponent(token)}`, fallbackUrl);
}

export function getContractShareUrl(token: string, fallbackUrl?: string): string {
  return buildCurrentOriginUrl(`/contracts/view/${encodeURIComponent(token)}`, fallbackUrl);
}

export function getQuotationShareUrl(token: string, fallbackUrl?: string): string {
  return buildCurrentOriginUrl(`/portal/${encodeURIComponent(token)}`, fallbackUrl);
}

export { buildCurrentOriginUrl };
