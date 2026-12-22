"use client";

import { Heart } from "lucide-react";
import { useFavorites } from "@/components/favorites/FavoritesProvider";
import { cn } from "@/lib/utils";

/**
 * כפתור שמירה. העיגול הנראה 34px ושטח המגע 44px, כדי שלא יכסה את
 * תמונת החברה. לאורח הלחיצה מובילה להתחברות וחוזרת לאותו עמוד.
 */
export function SaveButton({
  businessId, name, overlay = false, className,
}: { businessId: string; name: string; overlay?: boolean; className?: string }) {
  const { isSaved, toggle } = useFavorites();
  const saved = isSaved(businessId);
  return (
    <button
      type="button"
      onClick={() => toggle(businessId)}
      aria-pressed={saved}
      aria-label={saved ? `הסרת ${name} מהמועדפים` : `שמירת ${name} במועדפים`}
      className={cn("group/save relative z-10 grid h-11 w-11 shrink-0 place-items-center rounded-full", className)}
    >
      <span className={cn(
        "grid h-[2.125rem] w-[2.125rem] place-items-center rounded-full transition-[transform,background-color] duration-200 group-active/save:scale-90",
        overlay ? "bg-white/85 text-brand-900 shadow-sm backdrop-blur-md" : "text-ink-500 group-hover/save:bg-ink-100",
      )}>
        <Heart
          className={cn("h-[1.15rem] w-[1.15rem] transition-colors", saved && "heart-pop fill-accent-500 text-accent-500")}
          strokeWidth={2}
          aria-hidden="true"
        />
      </span>
    </button>
  );
}
