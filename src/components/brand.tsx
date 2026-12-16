import Image from "next/image";
import Link from "next/link";

export function Brand({
  variant = "horizontal",
}: {
  variant?: "horizontal" | "mobile" | "icon" | "mono";
}) {
  return (
    <Link href="/" className={`logo brand brand-${variant}`} aria-label="ExpertHub trang chủ">
      <Image
        src={variant === "mono" ? "/brand/expert-hub-mono.svg" : "/brand/expert-hub-icon.svg"}
        alt=""
        width={36}
        height={36}
        className="brand-icon"
      />
      {variant !== "icon" && <span aria-hidden="true">ExpertHub</span>}
    </Link>
  );
}
