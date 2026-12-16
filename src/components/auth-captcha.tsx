"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";

type Turnstile = {
  render: (element: HTMLElement, options: { sitekey: string; size: "flexible" }) => string;
  remove: (id: string) => void;
};

export function AuthCaptcha({ siteKey }: { siteKey: string }) {
  const widget = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const turnstile = (window as Window & { turnstile?: Turnstile }).turnstile;
    if (!ready || !widget.current || !turnstile) return;
    const id = turnstile.render(widget.current, { sitekey: siteKey, size: "flexible" });
    return () => turnstile.remove(id);
  }, [ready, siteKey]);
  return (
    <>
      <div ref={widget} />
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        onReady={() => setReady(true)}
      />
      <noscript>
        <p>Cần bật JavaScript để hoàn tất xác minh bảo mật.</p>
      </noscript>
    </>
  );
}
