import type { Metadata } from "next";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { EngagementProvider } from "@/components/engagement-context";
import { currentUser } from "@/lib/supabase/server";
import { LocaleProvider } from "@/components/locale";
import { getI18n } from "@/lib/i18n-server";
import { requestMetadata, structuredData } from "@/lib/seo";
import { preload } from "react-dom";
import "./globals.css";
import "./flagship.css";
const brandMetadata: Metadata = {
  referrer: "strict-origin",
  applicationName: "ExpertHub",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "16x16 32x32 48x48" },
      { url: "/favicon.svg", type: "image/svg+xml", sizes: "any" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};
export async function generateMetadata(): Promise<Metadata> {
  return { ...brandMetadata, ...(await requestMetadata()) };
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const [user, { language, t }, json] = await Promise.all([
    currentUser(),
    getI18n(),
    structuredData(),
  ]);
  preload("/fonts/inter-5.3.2/latin.woff2", {
    as: "font",
    type: "font/woff2",
    crossOrigin: "anonymous",
  });
  if (language === "vi") {
    preload("/fonts/inter-5.3.2/vietnamese.woff2", {
      as: "font",
      type: "font/woff2",
      crossOrigin: "anonymous",
    });
  }
  const content = (
    <>
      <SiteHeader />
      <span id="main-content" tabIndex={-1} />
      {children}
    </>
  );
  return (
    <html lang={language} data-scroll-behavior="smooth">
      <body>
        {json && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />}
        <LocaleProvider language={language}>
          <a className="skip-link" href="#main-content">
            {t("Chuyển đến nội dung chính")}
          </a>
          {user ? (
            <EngagementProvider key={user.id} user={user.id}>
              {content}
            </EngagementProvider>
          ) : (
            content
          )}
          <SiteFooter />
        </LocaleProvider>
      </body>
    </html>
  );
}
