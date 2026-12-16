import type { Metadata } from "next";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import "./globals.css";
export const metadata: Metadata = {
  referrer: "strict-origin",
  title: "ExpertHub — Gặp đúng người, đi xa hơn",
  description: "Bản xem trước ExpertHub: khám phá chuyên gia hư cấu theo nhu cầu của bạn.",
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
