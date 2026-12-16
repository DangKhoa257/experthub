"use client";

import Link, { useI18n } from "@/components/locale";
import Image from "next/image";

export function Brand({
  variant = "horizontal",
}: {
  variant?: "horizontal" | "mobile" | "icon" | "mono";
}) {
  const { t } = useI18n();
  return (
    <Link href="/" className={`logo brand brand-${variant}`} aria-label={t("ExpertHub trang chủ")}>
      <Image
        src={variant === "mono" ? "/brand/expert-hub-mono.svg" : "/brand/expert-hub-icon.svg"}
        alt=""
        width={48}
        height={29}
        className="brand-icon"
      />
      {variant !== "icon" && <span aria-hidden="true">ExpertHub</span>}
    </Link>
  );
}
