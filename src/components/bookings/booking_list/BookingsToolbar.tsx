"use client";

import ListToolbar, { ToolbarMetric } from "@/components/ui/ListToolbar";
import NewBookingButton from "../NewBookingButton";

interface BookingsToolbarProps {
  search: string;
  setSearch: (v: string) => void;
  statusFilter: string | null;
  setStatusFilter: (v: string | null) => void;
  upcomingCount: number;
  activeTripsCount: number;
  completedCount: number;
  /** Needs Attention groups ("Late return", "Refund owed"), shown when they have bookings. */
  attentionOptions?: { label: string; value: string; count: number }[];
}

export default function BookingsToolbar({
  search,
  setSearch,
  statusFilter,
  setStatusFilter,
  upcomingCount,
  activeTripsCount,
  completedCount,
  attentionOptions = [],
}: BookingsToolbarProps) {
  const metrics: ToolbarMetric[] = [
    { label: "New", value: upcomingCount, tone: "warning", filter: "pending" },
    { label: "Active", value: activeTripsCount, tone: "success", filter: "active" },
    { label: "Past", value: completedCount, tone: "neutral", filter: "completed" },
  ];
  const late = attentionOptions.find((option) => option.value === "late");

  return (
    <div className="hidden md:block">
      <ListToolbar
        metrics={metrics}
        attention={
          late && {
            label: "Late",
            value: late.count,
            filter: "late",
            tone: "danger",
          }
        }
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search bookings..."
        filterId="booking-status"
        filterLabel="Status"
        filterValue={statusFilter}
        onFilterChange={setStatusFilter}
        filterOptions={[
          { label: "Pending", value: "pending", count: upcomingCount },
          { label: "Confirmed", value: "confirmed" },
          { label: "Active", value: "active", count: activeTripsCount },
          { label: "Completed", value: "completed", count: completedCount },
          { label: "Cancelled", value: "cancelled" },
          { label: "No Show", value: "no_show" },
          { label: "Awaiting Mileage", value: "awaiting_mileage" },
          ...attentionOptions,
        ]}
        action={<NewBookingButton />}
      />
    </div>
  );
}
