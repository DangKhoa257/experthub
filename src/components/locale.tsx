"use client";

import Link from "next/link";
import { createContext, useContext, type ComponentProps, type ReactNode } from "react";
import { localization, localPath, type Language } from "@/lib/i18n";

const Locale = createContext(localization("vi"));

export function LocaleProvider({
  language,
  children,
}: {
  language: Language;
  children: ReactNode;
}) {
  return <Locale.Provider value={localization(language)}>{children}</Locale.Provider>;
}

export const useI18n = () => useContext(Locale);

export default function LocalLink({ href, ...props }: ComponentProps<typeof Link>) {
  const { language } = useI18n();
  const localized = typeof href === "string" ? localPath(href, language) : href;
  return <Link href={localized} {...props} />;
}
