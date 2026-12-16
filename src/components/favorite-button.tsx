"use client";

import Link from "next/link";
import { useState } from "react";
import { saveExpert } from "@/app/account/engagement/actions";
import { useEngagement } from "./engagement-context";
import { EngagementIcon } from "./engagement-icons";

export function FavoriteButton({ id, name }: { id: string; name: string }) {
  const { user, feed, setSaved, refresh } = useEngagement();
  const [pending, setPending] = useState<boolean | null>(null);
  const [error, setError] = useState(false);
  if (!user)
    return (
      <Link
        className="engagement-icon favorite-icon"
        href="/auth/login"
        aria-label={`Đăng nhập để lưu ${name}`}
      >
        <EngagementIcon name="heart" />
      </Link>
    );
  const saved = pending ?? feed?.favorites.includes(id) ?? false;
  return (
    <span className="favorite-control">
      <button
        type="button"
        className="engagement-icon favorite-icon"
        aria-label={`Lưu ${name}`}
        aria-pressed={saved}
        aria-busy={pending !== null}
        disabled={pending !== null || !feed}
        onClick={async () => {
          setPending(!saved);
          setError(false);
          try {
            if (!(await saveExpert(id, !saved))) throw new Error("Favorite unavailable");
            setSaved(id, !saved);
            refresh();
          } catch {
            setError(true);
          } finally {
            setPending(null);
          }
        }}
      >
        <EngagementIcon name="heart" />
      </button>
      {error && <small role="alert">Chưa lưu được. Hãy thử lại.</small>}
    </span>
  );
}
