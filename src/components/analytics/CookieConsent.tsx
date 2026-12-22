"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Cookie, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import {
  onOpenConsentPreferences, setConsent, useConsent,
} from "@/lib/analytics/consent";
import { useDialogFocus } from "@/lib/hooks/modal";

/**
 * הסכמה לעוגיות ומדידה (opt-in).
 *
 * · מוצג רק כשעוד לא נבחר דבר. "אישור" ו"דחייה" באותו משקל חזותי
 *   ובאותו מספר לחיצות — דחייה לא מוחבאת מאחורי "הגדרות".
 * · "העדפות" פותח חלון שבו עוגיות חיוניות מסומנות כקבועות, ומדידה
 *   היא מתג שהגולש שולט בו. אותו חלון נפתח מהקישור הקבוע בפוטר.
 * · יושב מעל סרגל הניווט הצף ולא עליו, ולא חוסם את העמוד.
 */
export function CookieConsent() {
  const consent = useConsent();
  const reduced = useReducedMotion();
  const [prefsOpen, setPrefsOpen] = useState(false);

  useEffect(() => onOpenConsentPreferences(() => setPrefsOpen(true)), []);

  const showBanner = consent === null && !prefsOpen;

  return (
    <>
      <AnimatePresence>
        {showBanner && (
          <motion.div
            role="region"
            aria-label="הסכמה לעוגיות"
            initial={{ opacity: 0, y: reduced ? 0 : 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reduced ? 0 : 16 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-x-3 z-[88] mx-auto max-w-2xl sm:inset-x-6"
            /* מעל כפתור הנגישות הצף (44px + 12px) כדי שלא יכסה את פינת הפס */
            style={{ bottom: "calc(var(--spacing-bottom-inset) + 4.25rem)" }}
          >
            <div className="glass-strong rounded-[1.5rem] p-4 sm:p-5">
              <div className="flex items-start gap-3">
                <span className="capsule-navy grid h-10 w-10 shrink-0 place-items-center rounded-full" aria-hidden="true">
                  <Cookie className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-brand-900">עוגיות ומדידה</p>
                  <p className="mt-1 text-xs leading-relaxed text-ink-600 sm:text-sm">
                    נשמח למדוד את השימוש באתר (כניסות, חיפושים ולחיצות) עם מזהה אקראי, כדי לשפר אותו.
                    שום מדידה לא פועלת בלי אישורכם.{" "}
                    <Link href="/privacy#cookies" className="font-bold text-brand-700 underline underline-offset-2">
                      מדיניות הפרטיות
                    </Link>
                  </p>
                </div>
              </div>
              <div className="mt-3.5 grid grid-cols-2 gap-2 sm:flex sm:justify-end">
                <Button variant="accent" size="sm" onClick={() => setConsent("granted")} className="sm:order-3">
                  אישור
                </Button>
                <Button variant="secondary" size="sm" onClick={() => setConsent("denied")} className="sm:order-2">
                  דחייה
                </Button>
                <button
                  type="button"
                  onClick={() => setPrefsOpen(true)}
                  className="col-span-2 min-h-10 text-xs font-bold text-brand-700 underline-offset-2 hover:underline sm:order-1 sm:col-span-1 sm:px-3"
                >
                  העדפות
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <PreferencesDialog
        open={prefsOpen}
        initial={consent === "granted"}
        onClose={() => setPrefsOpen(false)}
      />
    </>
  );
}

function PreferencesDialog({
  open, initial, onClose,
}: { open: boolean; initial: boolean; onClose: () => void }) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const [analytics, setAnalytics] = useState(initial);
  const [lastOpen, setLastOpen] = useState(open);
  if (open !== lastOpen) {
    setLastOpen(open);
    if (open) setAnalytics(initial);
  }
  useDialogFocus(open, ref, onClose);

  function save(value: boolean) {
    setConsent(value ? "granted" : "denied");
    onClose();
  }

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-[100] bg-brand-950/35 backdrop-blur-[3px]"
            aria-hidden="true"
          />
          <div className="pointer-events-none fixed inset-0 z-[101] flex items-end justify-center p-3 sm:items-center"
            style={{ paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 0.75rem)" }}>
          <motion.div
            ref={ref}
            role="dialog"
            aria-modal="true"
            aria-labelledby="consent-title"
            tabIndex={-1}
            initial={{ opacity: 0, y: reduced ? 0 : 30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reduced ? 0 : 20 }}
            transition={{ type: "spring", damping: 32, stiffness: 340 }}
            className="glass-strong pointer-events-auto max-h-full w-full max-w-lg overflow-y-auto rounded-[1.75rem] p-5 sm:p-6"
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 id="consent-title" className="font-display text-xl text-brand-900">העדפות עוגיות ומדידה</h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="סגירה"
                data-dialog-autofocus
                className="glass-tint grid h-11 w-11 place-items-center rounded-full text-brand-800"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <ul className="space-y-3">
              <li className="rounded-[1.125rem] border border-brand-100 bg-white/70 p-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-bold text-ink-900">עוגיות חיוניות</span>
                  <span className="rounded-full bg-brand-50 px-2.5 py-1 text-2xs font-bold text-brand-700">פעילות תמיד</span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-600">
                  התחברות, אבטחה, שמירת העדפות נגישות והבחירה שלכם כאן. בלעדיהן האתר לא עובד.
                </p>
              </li>
              <li className="rounded-[1.125rem] border border-brand-100 bg-white/70 p-4">
                <label className="flex cursor-pointer items-center justify-between gap-3">
                  <span className="text-sm font-bold text-ink-900">מדידה ושיפור האתר</span>
                  <input
                    type="checkbox"
                    role="switch"
                    checked={analytics}
                    onChange={(e) => setAnalytics(e.target.checked)}
                    aria-describedby="consent-analytics-desc"
                    className="peer sr-only"
                  />
                  <span
                    aria-hidden="true"
                    className="relative h-7 w-12 shrink-0 rounded-full bg-ink-300 transition-colors peer-checked:bg-brand-700 peer-focus-visible:outline peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent-500 after:absolute after:top-1 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition-[inset-inline-start] after:content-[''] after:[inset-inline-start:0.25rem] peer-checked:after:[inset-inline-start:1.5rem]"
                  />
                </label>
                <p id="consent-analytics-desc" className="mt-1.5 text-xs leading-relaxed text-ink-600">
                  ספירה, עם מזהה אקראי, של כניסות, מקורות תנועה, חיפושים, צפיות בספקים ולחיצות על טלפון,
                  וואטסאפ ומודעות. בלי שם, טלפון, מייל או כתובת IP.
                </p>
              </li>
            </ul>

            <div className="mt-5 grid grid-cols-2 gap-2">
              <Button variant="accent" onClick={() => save(analytics)}>שמירת הבחירה</Button>
              <Button variant="secondary" onClick={() => save(false)}>דחיית מדידה</Button>
            </div>
            <p className="mt-3 text-center text-2xs text-ink-500">
              אפשר לשנות בכל עת מהקישור &quot;העדפות עוגיות&quot; בתחתית העמוד.{" "}
              <Link href="/privacy#cookies" className="font-bold text-brand-700 underline underline-offset-2">מדיניות הפרטיות</Link>
            </p>
          </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}
