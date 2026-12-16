import type { Metadata } from "next";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { EngagementProvider } from "@/components/engagement-context";
import { currentUser } from "@/lib/supabase/server";
import "@fontsource-variable/inter/wght.css";
import "./globals.css";
export const metadata: Metadata = {
  referrer: "strict-origin",
  title: "ExpertHub — Gặp đúng người, đi xa hơn",
  description: "Bản xem trước ExpertHub: khám phá chuyên gia hư cấu theo nhu cầu của bạn.",
  applicationName: "ExpertHub",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "16x16 32x32 48x48" },
      { url: "/favicon.svg", type: "image/svg+xml", sizes: "any" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};
export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const user = await currentUser();
  const content = (
    <>
      <SiteHeader />
      <span id="main-content" tabIndex={-1} />
      {children}
    </>
  );
  return (
    <html lang="vi" data-scroll-behavior="smooth">
      <body>
        <a className="skip-link" href="#main-content">
          Chuyển đến nội dung chính
        </a>
        {user ? (
          <EngagementProvider key={user.id} user={user.id}>
            {content}
          </EngagementProvider>
        ) : (
          content
        )}
        <SiteFooter />
      </body>
    </html>
  );
}
