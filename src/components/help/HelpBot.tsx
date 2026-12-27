"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MessageCircleQuestion, X, Send, Search, Phone, ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";

export interface HelpBotFaq {
  id: string;
  question: string;
  answer: string;
}

type MsgIn =
  | { from: "user"; text: string }
  | { from: "bot"; text: string; links?: { href: string; label: string }[] };
type Msg = MsgIn & { id: number };

/**
 * בוט שאלות נפוצות צף.
 *
 * בלי AI ובלי שרת: התשובות הן אותן שאלות שנערכות בניהול (טבלת faq,
 * scope='global'), כך שהבוט והעמוד /faq תמיד מסונכרנים. שאלה חופשית
 * מותאמת לשאלה הקרובה ביותר לפי מילים משותפות; אם אין התאמה, הבוט
 * מציע לחפש עסקים עם אותו טקסט או לפנות אלינו.
 *
 * ממוקם בצד ההפוך לכפתור הנגישות ובאותו גובה, מעל סרגל הניווט
 * התחתון (--spacing-bottom-inset). לא מוצג בניהול.
 */
export function HelpBot({ faq, phone }: { faq: HelpBotFaq[]; phone?: string | null }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const nextId = useRef(1);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setOpen(false); triggerRef.current?.focus(); }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: "smooth" });
  }, [msgs]);

  if (pathname?.startsWith("/admin")) return null;

  const push = (...m: MsgIn[]) =>
    setMsgs((prev) => [...prev, ...m.map((x): Msg => ({ ...x, id: nextId.current++ }))]);

  const answerFaq = (f: HelpBotFaq) => {
    push({ from: "user", text: f.question }, { from: "bot", text: f.answer });
  };

  const ask = (raw: string) => {
    const text = raw.trim();
    if (!text) return;
    setInput("");
    const best = bestMatch(text, faq);
    if (best) {
      push({ from: "user", text }, { from: "bot", text: best.answer });
      return;
    }
    const links = [
      { href: `/search?q=${encodeURIComponent(text)}`, label: `חיפוש עסקים: "${text.slice(0, 40)}"` },
      { href: "/categories", label: "לכל הקטגוריות" },
      { href: "/contact", label: "לפנייה אלינו" },
    ];
    push(
      { from: "user", text },
      { from: "bot", text: "לא מצאתי תשובה מוכנה לשאלה הזו. אפשר לחפש עסקים עם הטקסט שכתבתם, או לפנות אלינו ונחזור אליכם.", links },
    );
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={open ? "סגירת עוזר השאלות" : "פתיחת עוזר השאלות"}
        data-floating-ui
        className={cn(
          "fixed z-[90] flex h-11 items-center gap-2 rounded-full pe-4 ps-3 sm:h-13 sm:pe-5 sm:ps-4",
          "bg-accent-500 text-white shadow-[0_10px_28px_-6px_rgba(208,54,4,0.55)]",
          "transition-transform duration-200 hover:scale-105 active:scale-95 motion-reduce:transition-none motion-reduce:hover:scale-100",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-600",
        )}
        style={{ insetInlineEnd: "0.75rem", bottom: "calc(var(--spacing-bottom-inset) + 0.75rem)" }}
      >
        {open ? <X className="h-5 w-5" aria-hidden="true" /> : <MessageCircleQuestion className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />}
        <span className="text-sm font-bold">{open ? "סגירה" : "שאלות?"}</span>
      </button>

      {open && (
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="false"
          aria-labelledby={titleId}
          className="glass-strong fixed z-[91] flex max-h-[min(72vh,600px)] w-[min(92vw,360px)] flex-col overflow-hidden rounded-[1.5rem] motion-safe:animate-[helpbot-in_.22s_cubic-bezier(.22,1,.36,1)]"
          style={{ insetInlineEnd: "0.75rem", bottom: "calc(var(--spacing-bottom-inset) + 4.5rem)" }}
        >
          <div className="flex items-center justify-between gap-3 bg-brand-800 px-4 py-3 text-white">
            <div className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-white/12" aria-hidden="true">
                <MessageCircleQuestion className="h-5 w-5" />
              </span>
              <div>
                <h2 id={titleId} className="text-sm font-bold text-white">איך אפשר לעזור?</h2>
                <p className="text-xs text-white/70">תשובות מהירות לשאלות נפוצות</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => { setOpen(false); triggerRef.current?.focus(); }}
              aria-label="סגירת עוזר השאלות"
              className="grid h-9 w-9 place-items-center rounded-full text-white/80 transition-colors hover:bg-white/12"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <div ref={logRef} className="flex-1 space-y-3 overflow-y-auto overscroll-contain bg-ink-50 px-3 py-3" aria-live="polite">
            <Bubble from="bot">
              היי! בחרו שאלה מהרשימה או כתבו שאלה משלכם.
            </Bubble>

            {faq.length > 0 && (
              <div>
                <p className="mb-1.5 px-1 text-xs font-bold text-ink-500">שאלות נפוצות</p>
                <ul className="flex flex-col gap-1.5">
                  {faq.slice(0, 8).map((f) => (
                    <li key={f.id}>
                      <button
                        type="button"
                        onClick={() => answerFaq(f)}
                        className="w-full rounded-xl border border-ink-200 bg-white px-3 py-2.5 text-start text-sm font-semibold text-ink-800 transition-colors hover:border-brand-300 hover:text-brand-700"
                      >
                        {f.question}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex flex-wrap gap-1.5">
              <QuickLink href="/search" onClick={() => setOpen(false)} icon={<Search className="h-4 w-4" aria-hidden="true" />}>חיפוש חברה</QuickLink>
              <QuickLink href="/faq" onClick={() => setOpen(false)}>כל השאלות</QuickLink>
              {phone && (
                <QuickLink href={`tel:${phone.replace(/[^\d+]/g, "")}`} icon={<Phone className="h-4 w-4" aria-hidden="true" />}>התקשרו אלינו</QuickLink>
              )}
            </div>
            {msgs.map((m) => (
              <Bubble key={m.id} from={m.from}>
                <span className="whitespace-pre-line">{m.text}</span>
                {m.from === "bot" && m.links && (
                  <span className="mt-2.5 flex flex-col gap-1.5">
                    {m.links.map((l) => (
                      <Link
                        key={l.href}
                        href={l.href}
                        onClick={() => setOpen(false)}
                        className="flex min-h-11 items-center justify-between gap-2 rounded-xl border border-brand-100 bg-white px-3 text-sm font-bold text-brand-700 transition-colors hover:border-brand-300"
                      >
                        {l.label}
                        <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                      </Link>
                    ))}
                  </span>
                )}
              </Bubble>
            ))}

          </div>

          <form
            onSubmit={(e) => { e.preventDefault(); ask(input); }}
            className="flex items-center gap-2 border-t border-ink-100 bg-white p-2.5"
          >
            <label htmlFor={`${titleId}-q`} className="sr-only">כתבו שאלה</label>
            <input
              ref={inputRef}
              id={`${titleId}-q`}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="כתבו שאלה…"
              maxLength={200}
              autoComplete="off"
              enterKeyHint="send"
              className="min-h-11 flex-1 rounded-full border border-ink-200 bg-ink-50 px-4 text-base text-ink-900 placeholder:text-ink-400 focus:border-brand-400 focus:outline-none"
            />
            <button
              type="submit"
              aria-label="שליחת השאלה"
              disabled={!input.trim()}
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand-800 text-white transition-opacity disabled:opacity-40"
            >
              <Send className="h-4.5 w-4.5 -scale-x-100" aria-hidden="true" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}

function Bubble({ from, children }: { from: "user" | "bot"; children: React.ReactNode }) {
  return (
    <div className={cn("flex", from === "user" ? "justify-start" : "justify-end")}>
      <p
        className={cn(
          "max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed",
          from === "user"
            ? "rounded-ss-md bg-brand-800 text-white"
            : "rounded-se-md border border-ink-100 bg-white text-ink-800",
        )}
      >
        {children}
      </p>
    </div>
  );
}

function QuickLink({ href, icon, children, onClick }: { href: string; icon?: React.ReactNode; children: React.ReactNode; onClick?: () => void }) {
  const cls = "inline-flex min-h-10 items-center gap-1.5 rounded-full border border-brand-100 bg-white px-3.5 text-sm font-bold text-brand-700 transition-colors hover:border-brand-300";
  return href.startsWith("tel:")
    ? <a href={href} className={cls}>{icon}{children}</a>
    : <Link href={href} onClick={onClick} className={cls}>{icon}{children}</Link>;
}

/* ───────── matching a free question to the closest FAQ ───────── */

const STOP = new Set(["של", "את", "על", "עם", "זה", "זו", "מה", "איך", "אני", "אפשר", "יש", "לא", "כן", "או", "גם", "כל", "אם", "האם", "רוצה", "צריך", "the", "a", "is"]);

/** מילים להשוואה: בלי סימנים, בלי מילות קישור, ובלי אות שימוש בתחילת מילה (ה, ו, ב, ל, מ, ש, כ). */
function tokens(s: string): string[] {
  return s
    .toLowerCase()
    .replace(/[\u0591-\u05C7]/g, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOP.has(w))
    .map((w) => (w.length > 3 ? w.replace(/^[והבלמשכ]/, "") : w))
    .filter((w) => w.length >= 2 && !STOP.has(w));
}

function bestMatch(q: string, faq: HelpBotFaq[]): HelpBotFaq | null {
  const qt = new Set(tokens(q));
  if (!qt.size) return null;
  let best: HelpBotFaq | null = null;
  let bestScore = 0;
  for (const f of faq) {
    const inQ = new Set(tokens(f.question));
    const inA = new Set(tokens(f.answer));
    let score = 0;
    for (const w of qt) {
      if (inQ.has(w)) score += 2;
      else if (inA.has(w)) score += 1;
      else if (w.length >= 4 && [...inQ].some((x) => x.startsWith(w) || w.startsWith(x))) score += 1;
    }
    if (score > bestScore) { bestScore = score; best = f; }
  }
  // לפחות התאמה אחת בשאלה עצמה, או שתי מילים בתשובה
  return bestScore >= 2 ? best : null;
}
