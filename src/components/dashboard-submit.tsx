"use client";

import { useFormStatus } from "react-dom";

export function DashboardSubmit({
  children,
  className = "button",
  label,
}: {
  children: string;
  className?: string;
  label?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      className={className}
      type="submit"
      disabled={pending}
      aria-label={pending ? "Đang lưu…" : label}
    >
      {pending ? "Đang lưu…" : children}
    </button>
  );
}
