"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { languageCookie, localPath, type Language } from "@/lib/i18n";
import { useI18n } from "./locale";

export function LanguageSwitch() {
  const { language, t } = useI18n();
  const path = usePathname();
  const search = useSearchParams().toString();
  return (
    <nav className="language-switch" aria-label={t("Ngôn ngữ")}>
      {(["vi", "en"] as const).map((value) => {
        const href = localPath(path + (search ? `?${search}` : ""), value);
        return (
          <a
            key={value}
            href={href}
            lang={value}
            hrefLang={value}
            aria-label={value === "vi" ? "Tiếng Việt" : "English"}
            aria-current={value === language ? "page" : undefined}
            onClick={() => rememberLanguage(value)}
          >
            {value.toUpperCase()}
          </a>
        );
      })}
    </nav>
  );
}

function rememberLanguage(language: Language) {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${languageCookie}=${language}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
}
