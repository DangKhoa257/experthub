import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getLanguage, languageHeader, localization, localPath } from "./i18n";

export const getI18n = cache(async () =>
  localization(getLanguage((await headers()).get(languageHeader))),
);

export async function localRedirect() {
  const { language } = await getI18n();
  return (path: string): never => redirect(localPath(path, language));
}
