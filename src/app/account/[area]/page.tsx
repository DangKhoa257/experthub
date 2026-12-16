import { notFound } from "next/navigation";
import { AdminDashboard } from "./admin-dashboard";
import { ExpertDashboard } from "./expert-dashboard";
import type { DashboardQuery } from "./management-ui";

export default async function RoleArea({
  params,
  searchParams,
}: {
  params: Promise<{ area: string }>;
  searchParams: Promise<DashboardQuery>;
}) {
  const { area } = await params;
  if (area !== "expert" && area !== "admin") notFound();
  const query = await searchParams;
  return area === "expert" ? <ExpertDashboard query={query} /> : <AdminDashboard query={query} />;
}
