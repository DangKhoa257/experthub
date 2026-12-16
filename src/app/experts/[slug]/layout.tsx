import { notFound } from "next/navigation";
import { loadExpert } from "@/lib/supabase/catalog";
import type { ReactNode } from "react";

export default async function ProfileLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  // Validate the route using the same request-scoped lookup as the page.
  if (!(await loadExpert(slug))) notFound();
  return children;
}
