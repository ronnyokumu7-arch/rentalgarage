// Shown inside the app frame the moment a page is opened, while its code
// arrives (only on the first visit; visited pages open at once).
import { PageSkeleton } from "@/components/layout/ShellSkeleton";

export default function DashboardLoading() {
  return <PageSkeleton />;
}
