"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import type { RealtimeChannel, SupabaseClient } from "@supabase/supabase-js";
import type { EngagementFeed } from "@/lib/engagement";

type Connection = "connecting" | "live" | "offline" | "retrying";
const EngagementContext = createContext<{
  user: string | null;
  feed: EngagementFeed | null;
  connection: Connection;
  revision: number;
  refresh: () => void;
  setSaved: (id: string, saved: boolean) => void;
}>({
  user: null,
  feed: null,
  connection: "offline",
  revision: 0,
  refresh: () => {},
  setSaved: () => {},
});
export const useEngagement = () => useContext(EngagementContext);

export function EngagementProvider({ user, children }: { user: string; children: ReactNode }) {
  const [feed, setFeed] = useState<EngagementFeed | null>(null);
  const [revision, setRevision] = useState(0);
  const [connection, setConnection] = useState<Connection>("connecting");
  const refresh = useCallback(() => setRevision((value) => value + 1), []);
  const setSaved = useCallback((id: string, saved: boolean) => {
    setFeed(
      (previous) =>
        previous && {
          ...previous,
          favorites: saved
            ? [...new Set([...previous.favorites, id])]
            : previous.favorites.filter((item) => item !== id),
        },
    );
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(
      async () => {
        try {
          const response = await fetch("/account/engagement/feed", {
            signal: controller.signal,
            cache: "no-store",
          });
          if (response.ok) {
            const next: EngagementFeed = await response.json();
            if (!controller.signal.aborted) setFeed(next);
          }
        } catch {
          // Reconnect and fallback synchronization load the current durable state.
        }
      },
      revision ? 150 : 0,
    );
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [revision]);

  useEffect(() => {
    let active = true;
    let client: SupabaseClient | undefined;
    let channel: RealtimeChannel | undefined;
    let refreshTimer: number | undefined;
    let invalidateTimer: number | undefined;
    let connecting = false;
    let subscribed = false;
    const controller = new AbortController();

    function invalidate() {
      clearTimeout(invalidateTimer);
      invalidateTimer = window.setTimeout(refresh, 180);
    }

    async function connect() {
      if (connecting || !navigator.onLine) return;
      connecting = true;
      clearTimeout(refreshTimer);
      try {
        const response = await fetch("/account/engagement/session", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("No realtime session");
        const { url, key, token, expiresAt } = await response.json();
        if (!client) {
          const { createClient } = await import("@supabase/supabase-js");
          if (!active) return;
          client = createClient(url, key, {
            auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
          });
        }
        if (!active) return;
        await client.realtime.setAuth(token);
        if (!active) return;
        if (!channel) {
          channel = client
            .channel(`engagement:${user}`, { config: { private: true } })
            .on("broadcast", { event: "changed" }, invalidate)
            .subscribe((status) => {
              if (!active) return;
              subscribed = status === "SUBSCRIBED";
              setConnection(subscribed ? "live" : navigator.onLine ? "retrying" : "offline");
              if (subscribed) refresh();
            });
        }
        refreshTimer = window.setTimeout(
          connect,
          Math.max(10_000, (expiresAt ?? 0) * 1000 - Date.now() - 30_000),
        );
      } catch {
        if (!active) return;
        subscribed = false;
        setConnection(navigator.onLine ? "retrying" : "offline");
        refreshTimer = window.setTimeout(connect, 30_000);
      } finally {
        connecting = false;
      }
    }

    function offline() {
      subscribed = false;
      setConnection("offline");
    }
    function online() {
      setConnection("retrying");
      refresh();
      void connect().then(() => {
        if (active && subscribed) setConnection("live");
      });
    }
    function focus() {
      if (!document.hidden && navigator.onLine) refresh();
    }
    window.addEventListener("online", online);
    window.addEventListener("offline", offline);
    document.addEventListener("visibilitychange", focus);
    const poll = window.setInterval(() => {
      if (!subscribed) focus();
    }, 30_000);
    if (!navigator.onLine) offline();
    void connect();
    return () => {
      active = false;
      controller.abort();
      clearTimeout(refreshTimer);
      clearTimeout(invalidateTimer);
      clearInterval(poll);
      window.removeEventListener("online", online);
      window.removeEventListener("offline", offline);
      document.removeEventListener("visibilitychange", focus);
      if (channel) void client?.removeChannel(channel);
      client?.realtime.disconnect();
    };
  }, [user, refresh]);

  return (
    <EngagementContext.Provider value={{ user, feed, connection, revision, refresh, setSaved }}>
      {children}
    </EngagementContext.Provider>
  );
}
