"use client";
import { useI18n } from "@/components/locale";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";

type Turnstile = {
  render: (
    element: HTMLElement,
    options: { sitekey: string; size: "flexible"; language: "vi" | "en" },
  ) => string;
  remove: (id: string) => void;
};

export function AuthCaptcha({ siteKey }: { siteKey: string }) {
  const { language, t } = useI18n();
  const widget = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const turnstile = (window as Window & { turnstile?: Turnstile }).turnstile;
    if (!ready || !widget.current || !turnstile) return;
    const id = turnstile.render(widget.current, { sitekey: siteKey, size: "flexible", language });
    return () => turnstile.remove(id);
  }, [language, ready, siteKey]);
  return (
    <>
      <div ref={widget} />
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        onReady={() => setReady(true)}
      />
      <noscript>
        <p>{t("Cần bật JavaScript để hoàn tất xác minh bảo mật.")}</p>
      </noscript>
    </>
  );
}
