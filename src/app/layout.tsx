import type { Metadata } from "next";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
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
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi" data-scroll-behavior="smooth">
      <body>
        <a className="skip-link" href="#main-content">
          Chuyển đến nội dung chính
        </a>
        <SiteHeader />
        <span id="main-content" tabIndex={-1} />
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
