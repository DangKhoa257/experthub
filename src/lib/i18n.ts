import english from "./messages-en.ts";

export type Language = "vi" | "en";
export const languageCookie = "experthub-language";
export const languageHeader = "x-experthub-language";
export const pathHeader = "x-experthub-path";

export const getLanguage = (value?: string | null): Language => (value === "en" ? "en" : "vi");

export const translate = (
  language: Language,
  message: string,
  values?: Record<string, string | number>,
) => {
  const dictionary: Record<string, string> = english;
  const localized =
    language === "en" && Object.hasOwn(dictionary, message) ? dictionary[message] : message;
  return values
    ? localized.replace(/\{(\w+)\}/g, (match, key: string) => values[key]?.toString() ?? match)
    : localized;
};

export type Translator = (message: string, values?: Record<string, string | number>) => string;

export function profileCount(count: number, language: Language) {
  if (language === "vi") return `${count} hồ sơ minh họa`;
  return `${count} fictional ${count === 1 ? "profile" : "profiles"}`;
}

export function localization(language: Language) {
  const t: Translator = (message, values) => translate(language, message, values);
  return { language, t };
}

export function splitLocale(path: string) {
  if (path === "/en" || path.startsWith("/en/"))
    return { language: "en" as const, pathname: path.slice(3) || "/" };
  return { language: "vi" as const, pathname: path };
}

export function localPath(href: string, language: Language) {
  if (!href.startsWith("/") || href.startsWith("//")) return href;
  const [, path, suffix] = /^([^?#]*)(.*)$/.exec(href) ?? [];
  const { pathname } = splitLocale(path);
  return (language === "en" ? `/en${pathname === "/" ? "" : pathname}` : pathname) + suffix;
}
