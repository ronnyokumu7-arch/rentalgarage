// src/app/super-admin/subscriptions/page.tsx
import { redirect } from "next/navigation";

/** Subscription approvals live on the Agencies page now; old links land on that tab. */
export default function SubscriptionsPage() {
  redirect("/super-admin/agencies?tab=subscriptions");
}
