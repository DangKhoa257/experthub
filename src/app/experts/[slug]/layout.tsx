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
  // Resolve missing profiles before the segment's streaming fallback can be sent.
  if (!(await loadExpert(slug))) notFound();
  return children;
}
