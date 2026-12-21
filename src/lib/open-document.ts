// src/lib/open-document.ts
// Open a private document in a new tab: a short-lived signed link when the
// storage gives one, otherwise the downloaded file (revoked after a minute).

/** Call inside the click handler, so popup blockers allow the new tab. */
export async function openDocumentInNewTab(
  getLink: () => Promise<string | null>,
  getFile: () => Promise<Blob>,
): Promise<boolean> {
  const tab = window.open("about:blank", "_blank");
  try {
    const link = await getLink();
    const url = link ?? URL.createObjectURL(await getFile());
    if (tab) {
      tab.opener = null;
      tab.location.href = url;
    }
    if (!link) window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    return true;
  } catch {
    tab?.close();
    return false;
  }
}
