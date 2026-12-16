"use client";
import { useI18n } from "@/components/locale";

import { useFormStatus } from "react-dom";

export function DashboardSubmit({
  children,
  className = "button",
  label,
  pendingText,
}: {
  children: string;
  className?: string;
  label?: string;
  pendingText?: string;
}) {
  const { t } = useI18n();
  const busyLabel = pendingText ?? t("Đang lưu…");
  const { pending } = useFormStatus();
  return (
    <button
      className={className}
      type="submit"
      disabled={pending}
      aria-label={pending ? busyLabel : label}
    >
      {pending ? busyLabel : children}
    </button>
  );
}
