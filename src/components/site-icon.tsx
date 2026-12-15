import Image from "next/image";

export function SiteIcon({ name, size = 24 }: { name: string; size?: number }) {
  return <Image src={`/icons/${name}.svg`} width={size} height={size} alt="" />;
}
