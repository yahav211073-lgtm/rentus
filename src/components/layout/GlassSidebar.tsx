"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronLeft, LogOut, Phone, Store, UserRound, X } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { CategoryIcon } from "@/components/ui/CategoryIcon";
import { NAV_LINKS, dashboardHrefFor } from "@/components/layout/nav-links";
import { useDialogFocus, useModalLock } from "@/lib/hooks/modal";
import { cn } from "@/lib/utils";
import type { CurrentUser } from "@/lib/auth";
import type { Category } from "@/types/domain";

/** תפריט הצד: לוח זכוכית חלבית שנפתח מימין, מהצד של כפתור התפריט. */
export function GlassSidebar({
  open, onClose, user, initial, categories, phone,
}: {
  open: boolean;
  onClose: () => void;
  user: CurrentUser | null;
  initial: string | null;
  categories: Category[];
  phone: string;
}) {
  const reduced = useReducedMotion();
  const pathname = usePathname();
  const panelRef = useRef<HTMLDivElement>(null);
  useModalLock(open);
  useDialogFocus(open, panelRef, onClose);
  const offscreen = { x: reduced ? 0 : "108%", opacity: reduced ? 0 : 1 };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.22 }}
            onClick={onClose} aria-hidden="true"
            className="fixed inset-0 z-[84] bg-brand-950/25 backdrop-blur-[5px] lg:hidden"
          />
          <motion.div
            ref={panelRef} role="dialog" aria-modal="true" aria-label="תפריט ניווט" tabIndex={-1}
            initial={offscreen} animate={{ x: 0, opacity: 1 }} exit={offscreen}
            transition={{ type: "spring", damping: 34, stiffness: 340 }}
            className="glass-panel fixed bottom-2.5 right-2.5 top-2.5 z-[85] flex w-[min(84vw,340px)] flex-col overflow-hidden rounded-[var(--radius-sheet)] outline-none lg:hidden"
            style={{ marginTop: "env(safe-area-inset-top, 0px)", marginBottom: "env(safe-area-inset-bottom, 0px)" }}
          >
            <div className="flex items-center gap-2 p-3 pb-2">
              <Link href={user ? dashboardHrefFor(user.role) : "/login"} className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl p-1">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-navy text-lg font-bold text-white">
                  {initial ?? <UserRound className="h-5.5 w-5.5" aria-hidden="true" />}
                </span>
                <span className="min-w-0 leading-tight">
                  <span className="block truncate font-bold text-ink-900">{user ? (user.fullName ?? "האזור האישי") : "כניסה לחשבון"}</span>
                  <span className="mt-0.5 block truncate text-xs text-ink-600">{user ? user.email : "מועדפים וניהול החברה"}</span>
                </span>
              </Link>
              <button
                type="button" onClick={onClose} aria-label="סגירת תפריט" data-dialog-autofocus
                className="grid h-11 w-11 shrink-0 place-items-center self-start rounded-full bg-white/70 text-ink-800 ring-1 ring-ink-900/5 transition-transform active:scale-95"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <nav aria-label="ניווט נייד" className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-3">
              <ul className="border-t border-ink-900/8 pt-2">
                {NAV_LINKS.map(({ href, label, Icon }) => {
                  const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
                  return (
                    <li key={href}>
                      <Link
                        href={href} aria-current={active ? "page" : undefined}
                        className={cn(
                          "flex min-h-12 items-center gap-3.5 rounded-2xl px-3 text-[0.9375rem] transition-colors",
                          active ? "bg-white font-bold text-accent-600 shadow-sm" : "font-medium text-ink-900 active:bg-white/70",
                        )}
                      >
                        <Icon className="h-[1.35rem] w-[1.35rem] shrink-0" strokeWidth={active ? 2.3 : 1.9} aria-hidden="true" />
                        {label}
                      </Link>
                    </li>
                  );
                })}
              </ul>

              {categories.length > 0 && (
                <>
                  <p className="mb-1 mt-3 border-t border-ink-900/8 px-3 pt-4 text-xs font-bold text-ink-600">קטגוריות</p>
                  <ul>
                    {categories.map((c) => (
                      <li key={c.id}>
                        <Link href={`/category/${c.slug}`} className="flex min-h-12 items-center gap-3 rounded-2xl px-2.5 text-sm font-medium text-ink-900 active:bg-white/70">
                          <span className="relative grid h-8 w-8 shrink-0 place-items-center overflow-hidden rounded-lg bg-white/80 text-brand-800">
                            {c.imageUrl
                              ? <Image src={c.imageUrl} alt="" fill sizes="64px" className="object-cover" />
                              : <CategoryIcon name={c.icon} className="h-4 w-4" />}
                          </span>
                          <span className="min-w-0 flex-1 truncate">{c.name}</span>
                          {(c.businessCount ?? 0) > 0 && <span className="text-xs tabular-nums text-ink-600">{c.businessCount}</span>}
                          <ChevronLeft className="h-4 w-4 text-ink-500" aria-hidden="true" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </nav>

            <div className="border-t border-ink-900/8 p-3">
              <ButtonLink href="/business/register" variant="accent" size="md" fullWidth icon={<Store className="h-4.5 w-4.5" aria-hidden="true" />}>
                הצטרפות לחברות
              </ButtonLink>
              {(phone || user) && (
                <div className="mt-1 flex items-center justify-between text-sm font-medium text-ink-700">
                  {phone && (
                    <a href={`tel:${phone}`} className="inline-flex min-h-11 items-center gap-2 px-2">
                      <Phone className="h-4 w-4" aria-hidden="true" /><span dir="ltr">{phone}</span>
                    </a>
                  )}
                  {user && (
                    <form action="/api/auth/signout" method="post" className="ms-auto">
                      <button type="submit" className="inline-flex min-h-11 items-center gap-2 px-2">
                        <LogOut className="h-4 w-4" aria-hidden="true" />התנתקות
                      </button>
                    </form>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
