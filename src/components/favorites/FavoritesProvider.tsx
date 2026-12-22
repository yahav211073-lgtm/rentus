"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

interface FavoritesValue {
  isSaved: (id: string) => boolean;
  toggle: (id: string) => void;
}

const FavoritesContext = createContext<FavoritesValue>({ isSaved: () => false, toggle: () => {} });
export const useFavorites = () => useContext(FavoritesContext);

/**
 * מצב המועדפים לכל האתר.
 *
 * המזהים מהשרת הם מקור האמת; מה שנלחץ בסשן נשמר כדריסה מעליהם. כך
 * התחברות או רענון של השרת מעדכנים את הלבבות בלי לסנכרן state, ולחיצה
 * מגיבה מיד ומתהפכת בחזרה רק אם השמירה נכשלה.
 */
export function FavoritesProvider({
  savedIds, isLoggedIn, children,
}: { savedIds: string[]; isLoggedIn: boolean; children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [overrides, setOverrides] = useState<Record<string, boolean>>({});
  const [error, setError] = useState("");
  const base = useMemo(() => new Set(savedIds), [savedIds]);

  const isSaved = useCallback((id: string) => overrides[id] ?? base.has(id), [overrides, base]);

  const toggle = useCallback(async (id: string) => {
    if (!isLoggedIn) {
      router.push(`/login?next=${encodeURIComponent(pathname)}`);
      return;
    }
    const saved = !(overrides[id] ?? base.has(id));
    setError("");
    setOverrides((o) => ({ ...o, [id]: saved }));
    const ok = await fetch("/api/favorites", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ businessId: id, saved }),
    }).then((r) => r.ok, () => false);
    if (!ok) {
      setOverrides((o) => ({ ...o, [id]: !saved }));
      setError("השמירה נכשלה. נסו שוב.");
    }
  }, [isLoggedIn, router, pathname, overrides, base]);

  const value = useMemo(() => ({ isSaved, toggle }), [isSaved, toggle]);
  return (
    <FavoritesContext value={value}>
      {children}
      <p role="status" className="sr-only">{error}</p>
    </FavoritesContext>
  );
}
