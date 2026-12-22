// src/lib/api/fetchAllPages.ts
import apiClient from "@/lib/api-client";
import type { PaginatedResponse } from "@/lib/types";

/** Largest page the backend serves (Query le=200). */
export const MAX_PAGE_SIZE = 200;

/** Stop runaway loops if a response ever misreports its total. */
const MAX_PAGES = 500;

/**
 * Fetch every page of a paginated list endpoint and return all items.
 * Lists that must be complete (an agency's clients, pickers, search) use this
 * instead of reading only the first page.
 */
export async function fetchAllPages<T>(
  path: string,
  params: Record<string, unknown> = {},
): Promise<T[]> {
  const items: T[] = [];
  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const { data } = await apiClient.get<PaginatedResponse<T>>(path, {
      params: { ...params, page, page_size: MAX_PAGE_SIZE },
    });
    items.push(...data.items);
    if (data.items.length < MAX_PAGE_SIZE || items.length >= data.total) break;
  }
  return items;
}
