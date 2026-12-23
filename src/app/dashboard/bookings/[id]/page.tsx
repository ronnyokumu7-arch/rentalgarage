"use client";

import { useParams } from "next/navigation";
import BookingDetailView from "@/components/booking-detail/BookingDetailView";

export default function BookingDetailPage() {
  const params = useParams();
  // Full width, like the car, client and driver pages.
  return <BookingDetailView bookingId={Number(params?.id)} />;
}
