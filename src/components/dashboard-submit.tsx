"use client";

import { useFormStatus } from "react-dom";

export function DashboardSubmit({
  children,
  className = "button",
  label,
  pendingText = "Đang lưu…",
}: {
  children: string;
  className?: string;
  label?: string;
  pendingText?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      className={className}
      type="submit"
      disabled={pending}
      aria-label={pending ? pendingText : label}
    >
      {pending ? pendingText : children}
    </button>
  );
}
