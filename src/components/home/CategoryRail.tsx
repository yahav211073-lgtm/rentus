"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { CategoryIcon } from "@/components/ui/CategoryIcon";
import { LayoutGrid } from "lucide-react";
import { RailArrows } from "@/components/ui/RailArrows";
import { cn } from "@/lib/utils";
import type { Category } from "@/types/domain";

/**
 * סרגל הקטגוריות — מתחת לחיפוש בעמוד הבית ובעמודי הקטגוריה.
 *
 * אותו סרגל בשני המקומות, ולכן בחירה מרגישה כמו החלפת לשונית: הקו
 * הכתום זז מיד עם הלחיצה (עוד לפני שהעמוד נטען) והפריט הפעיל נגלל
 * לתוך התצוגה. בלי הגבלת כמות — כל קטגוריות-העל מהמערכת.
 */
export function CategoryRail({
  categories, activeSlug,
}: { categories: Pick<Category, "id" | "slug" | "name" | "icon" | "imageUrl">[]; activeSlug?: string }) {
  const pathname = usePathname();
  const reduced = useReducedMotion();
  const listRef = useRef<HTMLUListElement>(null);
  const [pressed, setPressed] = useState<{ key: string; from: string } | null>(null);
  const current = pressed && pressed.from === pathname ? pressed.key : (activeSlug ?? "all");

  useEffect(() => {
    const list = listRef.current;
    const item = list?.querySelector<HTMLElement>("[aria-current]");
    if (!list || !item) return;
    const delta = item.getBoundingClientRect().left + item.offsetWidth / 2
      - (list.getBoundingClientRect().left + list.clientWidth / 2);
    list.scrollLeft += delta;
  }, [activeSlug]);

  if (categories.length === 0) return null;
  const items = [
    { key: "all", href: "/", name: "הכל", icon: null, imageUrl: null },
    ...categories.map((c) => ({ key: c.slug, href: `/category/${c.slug}`, name: c.name, icon: c.icon, imageUrl: c.imageUrl })),
  ];

  return (
    <nav aria-label="קטגוריות" className="relative">
      <ul ref={listRef} className="no-scrollbar -mx-4 flex gap-2 border-b border-ink-200 overflow-x-auto px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:gap-1 lg:px-0">
        {items.map((item) => {
          const active = item.key === current;
          return (
            <li key={item.key} className="w-[4.875rem] shrink-0 lg:w-[5.75rem]">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                onClick={() => setPressed({ key: item.key, from: pathname })}
                className="group relative flex h-[5.5rem] flex-col items-center gap-1.5 pt-1 transition-transform active:scale-95"
              >
                <span className={cn(
                  "relative grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-[0.875rem] transition-colors duration-200",
                  active ? "bg-field text-accent-600" : "bg-field text-brand-800 group-hover:bg-ink-200",
                )}>
                  {item.imageUrl ? (
                    <Image src={item.imageUrl} alt="" fill sizes="92px" className="object-cover" />
                  ) : item.key === "all" ? (
                    <LayoutGrid className="h-[1.4rem] w-[1.4rem]" strokeWidth={1.9} aria-hidden="true" />
                  ) : (
                    <CategoryIcon name={item.icon} className="h-[1.4rem] w-[1.4rem]" />
                  )}
                </span>
                <span className={cn(
                  "line-clamp-2 text-center text-xs leading-[1.15] transition-colors",
                  active ? "font-bold text-accent-600" : "font-medium text-ink-700",
                )}>
                  {item.name}
                </span>
                {active && (
                  <motion.span
                    layoutId="category-rail-line"
                    transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 480, damping: 36 }}
                    className="absolute inset-x-2 bottom-0 h-[3px] rounded-t-full bg-accent-500"
                    aria-hidden="true"
                  />
                )}
              </Link>
            </li>
          );
        })}
      </ul>
      <RailArrows target={listRef} labels={["לקטגוריות הקודמות", "לקטגוריות הבאות"]} />
    </nav>
  );
}
