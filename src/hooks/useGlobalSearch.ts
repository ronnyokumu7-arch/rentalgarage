// src/hooks/useGlobalSearch.ts
"use client";

import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { clientsApi } from "@/lib/api/clients";
import { clientStatusInfo, shownClientStatus } from "@/lib/clients/shownStatus";
import type { StatusInfo } from "@/lib/status";
import { bookingsApi } from "@/lib/api/bookings";
import { vehiclesApi } from "@/lib/api/vehicles";
import { useAuth } from "@/context/auth-context";
import type { Client, Booking, Vehicle } from "@/lib/types";
import type { Icon } from "@phosphor-icons/react";
import { getPagesForRole, toPageResult, type RegistrySection } from "@/lib/search/page-registry";
import { statusesInText, statusesForEntity, isPureStatusQuery } from "@/lib/search/status-registry";
import { localPhone } from "@/lib/phone";

/* ──────────────────────────────────────────────────────────────────────
   Public types
────────────────────────────────────────────────────────────────────── */

export type SearchScope = "all" | "clients" | "bookings" | "fleet";

export interface ClientResult {
  type: "client";
  id: number;
  full_name: string;
  phone: string | null;
  email: string | null;
  /** The shown status: Active with an expired licence reads Inactive (lib/clients/shownStatus). */
  status: string;
  /** The pill for that status, with the reason in its tooltip. */
  status_info: StatusInfo;
  id_number: string | null;
}

export interface BookingResult {
  type: "booking";
  id: number;
  booking_number: string | null;
  client_name: string | null;
  client_phone: string | null;
  vehicle_name: string | null;
  vehicle_plate: string | null;
  status: string;
  start_date: string;
  end_date: string;
}

export interface VehicleResult {
  type: "vehicle";
  id: number;
  make: string;
  model: string;
  plate_number: string;
  status: string;
  current_mileage: number;
}

export interface PageResult {
  type: "page";
  label: string;
  description: string;
  href: string;
  icon: Icon;
  section: RegistrySection;
}

export interface GroupedResults {
  pages: PageResult[];
  clients: ClientResult[];
  bookings: BookingResult[];
  vehicles: VehicleResult[];
  total: number;
  /** Statuses the query implicitly referenced, for UI chips. */
  detectedStatuses: string[];
}

export interface UseGlobalSearchReturn {
  loading: boolean;
  error: string | null;
  results: GroupedResults;
  refetch: () => Promise<void>;
}

/* ──────────────────────────────────────────────────────────────────────
   Config
────────────────────────────────────────────────────────────────────── */

const PER_CATEGORY_CAP = 50;
const STATUS_ONLY_PAGE_BOOST = 10;

/* ──────────────────────────────────────────────────────────────────────
   Text helpers
────────────────────────────────────────────────────────────────────── */

function tokenize(q: string): string[] {
  return q
    .toLowerCase()
    .replace(/[^a-z0-9_\s-]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

/**
 * ✅ AND-token matcher — every token must match at least one haystack.
 * This is the "Nissan" vs "Nissan Sylphy" fix:
 *   - tokens = ["nissan"] → matches any vehicle whose haystack contains "nissan"
 *   - tokens = ["nissan", "sylphy"] → only matches rows where BOTH appear
 *     (either in the same field, or across different fields on the same row)
 *
 * Substring matching is bidirectional so partial words work
 * ("syl" matches "Sylphy", "niss" matches "Nissan"). Empty haystacks
 * are skipped. Empty token list → true (no constraint).
 */
function allTokensMatch(tokens: string[], haystacks: Array<string | number | null | undefined>): boolean {
  if (tokens.length === 0) return true;

  const clean = haystacks
    .map((h) => (h == null ? "" : String(h)))
    .filter((h) => h.length > 0)
    .map((h) => h.toLowerCase());

  if (clean.length === 0) return false;

  for (const tok of tokens) {
    let hit = false;
    for (const hay of clean) {
      if (hay.includes(tok) || tok.includes(hay)) {
        hit = true;
        break;
      }
    }
    if (!hit) return false;
  }
  return true;
}

/* ──────────────────────────────────────────────────────────────────────
   Entity matchers — text AND status-aware
────────────────────────────────────────────────────────────────────── */

function matchesClientText(c: Client, tokens: string[]): boolean {
  return allTokensMatch(tokens, [
    c.full_name,
    c.first_name,
    c.last_name,
    c.phone,
    localPhone(c.phone),
    c.email,
    c.id_number,
    c.dl_number,
    c.id_type,
    c.residential_address,
    c.work_address,
    c.next_of_kin_name,
    c.next_of_kin_phone,
    localPhone(c.next_of_kin_phone),
  ]);
}

function clientHasStatus(c: Client, statuses: Set<string>): boolean {
  if (statuses.size === 0) return true;
  const verificationStatuses = new Set(statusesForEntity("client_verification").map((s) => s.value));
  for (const s of statuses) {
    if (verificationStatuses.has(s) && c.verification_status === s) return true;
    if (shownClientStatus(c) === s) return true;
  }
  return false;
}

function matchesBookingText(b: Booking, tokens: string[]): boolean {
  const client = b.client as Client | undefined;
  const vehicle = b.vehicle as Vehicle | undefined;
  return allTokensMatch(tokens, [
    b.booking_number,
    String(b.id),
    b.destination,
    b.pickup_location,
    b.return_location,
    b.client_name,
    b.client_phone,
    localPhone(b.client_phone),
    client?.full_name,
    client?.first_name,
    client?.last_name,
    client?.phone,
    localPhone(client?.phone),
    client?.email,
    client?.id_number,
    b.vehicle_name,
    b.vehicle_plate,
    vehicle?.make,
    vehicle?.model,
    vehicle?.plate_number,
    vehicle?.vin,
  ]);
}

function bookingHasStatus(b: Booking, statuses: Set<string>): boolean {
  if (statuses.size === 0) return true;
  const cancellationReasons = new Set(statusesForEntity("cancellation_reason").map((s) => s.value));
  for (const s of statuses) {
    if (b.status === s) return true;
    if (cancellationReasons.has(s) && b.cancellation_reason === s) return true;
  }
  return false;
}

function matchesVehicleText(v: Vehicle, tokens: string[]): boolean {
  return allTokensMatch(tokens, [
    v.make,
    v.model,
    v.plate_number,
    v.vin,
    `${v.make} ${v.model}`,
    `${v.plate_number}`.replace(/\s+/g, ""),
  ]);
}

function vehicleHasStatus(v: Vehicle, statuses: Set<string>): boolean {
  if (statuses.size === 0) return true;
  for (const s of statuses) {
    if (v.status === s) return true;
  }
  return false;
}

/* ──────────────────────────────────────────────────────────────────────
   Page matcher — text, alias, or status-keyword
────────────────────────────────────────────────────────────────────── */

function pageMatches(
  entry: ReturnType<typeof getPagesForRole>[number],
  tokens: string[],
  rawLower: string,
  detectedStatuses: Set<string>
): boolean {
  // 1. Label / description / section / aliases / statusKeywords
  const haystacks: string[] = [
    entry.label,
    entry.description,
    entry.section,
    ...entry.aliases,
    ...(entry.statusKeywords ?? []),
  ];

  if (allTokensMatch(tokens, haystacks)) return true;
  if (haystacks.some((h) => h.toLowerCase().includes(rawLower))) return true;

  // 2. Status keyword cross-match
  if (detectedStatuses.size > 0 && entry.statusKeywords) {
    for (const k of entry.statusKeywords) {
      if (detectedStatuses.has(k)) return true;
    }
  }

  return false;
}

/* ──────────────────────────────────────────────────────────────────────
   Hook
────────────────────────────────────────────────────────────────────── */

/**
 * The searchable lists, kept in memory for the session (per signed-in user and
 * agency) so the search box opens with results ready instead of starting empty
 * and jumping taller once the lists arrive. Refreshed quietly in the background.
 */
interface SearchData {
  key: string;
  clients: Client[];
  bookings: Booking[];
  vehicles: Vehicle[];
  at: number;
}
let searchCache: SearchData | null = null;
const CACHE_FRESH_MS = 60_000;

export function useGlobalSearch(query: string): UseGlobalSearchReturn {
  const { user } = useAuth();
  const cacheKey = `${user?.id ?? ""}:${user?.tenant_id ?? ""}`;
  const cached = searchCache?.key === cacheKey ? searchCache : null;
  const [clients, setClients] = useState<Client[]>(cached?.clients ?? []);
  const [bookings, setBookings] = useState<Booking[]>(cached?.bookings ?? []);
  const [vehicles, setVehicles] = useState<Vehicle[]>(cached?.vehicles ?? []);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const inFlight = useRef(false);

  const pagesForRole = useMemo(() => getPagesForRole(user?.role), [user?.role]);

  const fetchAll = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    // A spinner only when there is nothing to show yet; a refresh stays silent.
    const hasData = searchCache?.key === cacheKey;
    if (!hasData) setLoading(true);
    setError(null);
    try {
      const [c, b, v] = await Promise.all([
        // Invited clients too (they open on their profile, which offers the link).
        clientsApi.list({ include_invited: true }),
        bookingsApi.list({ page_size: 200 }),
        vehiclesApi.list({ page_size: 200 }),
      ]);
      searchCache = { key: cacheKey, clients: c ?? [], bookings: b ?? [], vehicles: v ?? [], at: Date.now() };
      setClients(c ?? []);
      setBookings(b ?? []);
      setVehicles(v ?? []);
    } catch (err) {
      console.error("Global search fetch failed:", err);
      if (!hasData) setError("Failed to load search data. Try again.");
    } finally {
      inFlight.current = false;
      setLoading(false);
    }
  }, [cacheKey]);

  useEffect(() => {
    if (searchCache?.key === cacheKey && Date.now() - searchCache.at < CACHE_FRESH_MS) return;
    fetchAll();
  }, [fetchAll, cacheKey]);

  const results = useMemo<GroupedResults>(() => {
    const raw = query.trim();
    if (!raw) {
      return {
        pages: [],
        clients: [],
        bookings: [],
        vehicles: [],
        total: 0,
        detectedStatuses: [],
      };
    }

    const tokens = tokenize(raw);
    const rawLower = raw.toLowerCase();

    /* 1. Status detection — from typed text. */
    const detectedStatuses = statusesInText(raw);
    const isPureStatus = isPureStatusQuery(raw);

    /* 2. Filter to statuses that make sense for each entity. */
    const clientStatuses = new Set(
      Array.from(detectedStatuses).filter(
        (s) =>
          statusesForEntity("client").some((d) => d.value === s) ||
          statusesForEntity("client_verification").some((d) => d.value === s)
      )
    );
    const bookingStatuses = new Set(
      Array.from(detectedStatuses).filter(
        (s) =>
          statusesForEntity("booking").some((d) => d.value === s) ||
          statusesForEntity("cancellation_reason").some((d) => d.value === s)
      )
    );
    const vehicleStatuses = new Set(
      Array.from(detectedStatuses).filter((s) => statusesForEntity("vehicle").some((d) => d.value === s))
    );

    /* 3. Pages — role-scoped, status-aware, weighted. */
    const pages: PageResult[] = [];
    const pageWeights: Array<{ result: PageResult; weight: number }> = [];

    for (const entry of pagesForRole) {
      if (!pageMatches(entry, tokens, rawLower, detectedStatuses)) continue;

      let weight = entry.weight ?? 0;
      if (isPureStatus && (entry.statusKeywords ?? []).some((k) => detectedStatuses.has(k))) {
        weight += STATUS_ONLY_PAGE_BOOST;
      }
      pageWeights.push({ result: toPageResult(entry), weight });
    }

    pageWeights.sort((a, b) => b.weight - a.weight);
    for (const { result } of pageWeights) pages.push(result);

    /* 4. Data rows — text match AND status match. */
    const textTokensForEntities = isPureStatus ? [] : tokens;

    const clientsOut: ClientResult[] = clients
      .filter(
        (c) =>
          (textTokensForEntities.length === 0 || matchesClientText(c, textTokensForEntities)) &&
          clientHasStatus(c, clientStatuses)
      )
      .slice(0, PER_CATEGORY_CAP)
      .map((c) => ({
        type: "client",
        id: c.id,
        full_name: c.full_name,
        phone: c.phone ?? null,
        email: c.email ?? null,
        status: shownClientStatus(c),
        status_info: clientStatusInfo(c),
        id_number: c.id_number ?? null,
      }));

    const bookingsOut: BookingResult[] = bookings
      .filter(
        (b) =>
          (textTokensForEntities.length === 0 || matchesBookingText(b, textTokensForEntities)) &&
          bookingHasStatus(b, bookingStatuses)
      )
      .slice(0, PER_CATEGORY_CAP)
      .map((b) => ({
        type: "booking",
        id: b.id,
        booking_number: b.booking_number ?? null,
        client_name: b.client_name ?? b.client?.full_name ?? null,
        client_phone: b.client_phone ?? b.client?.phone ?? null,
        vehicle_name: b.vehicle_name ?? (b.vehicle ? `${b.vehicle.make} ${b.vehicle.model}` : null),
        vehicle_plate: b.vehicle_plate ?? b.vehicle?.plate_number ?? null,
        status: b.status,
        start_date: b.start_date,
        end_date: b.end_date,
      }));

    const vehiclesOut: VehicleResult[] = vehicles
      .filter(
        (v) =>
          (textTokensForEntities.length === 0 || matchesVehicleText(v, textTokensForEntities)) &&
          vehicleHasStatus(v, vehicleStatuses)
      )
      .slice(0, PER_CATEGORY_CAP)
      .map((v) => ({
        type: "vehicle",
        id: v.id,
        make: v.make,
        model: v.model,
        plate_number: v.plate_number,
        status: v.status,
        current_mileage: v.current_mileage,
      }));

    return {
      pages,
      clients: clientsOut,
      bookings: bookingsOut,
      vehicles: vehiclesOut,
      total: pages.length + clientsOut.length + bookingsOut.length + vehiclesOut.length,
      detectedStatuses: Array.from(detectedStatuses),
    };
  }, [query, pagesForRole, clients, bookings, vehicles]);

  return { loading, error, results, refetch: fetchAll };
}
