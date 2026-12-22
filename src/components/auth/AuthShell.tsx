import type { ReactNode } from "react";

/**
 * מעטפת מסכי כניסה/הרשמה — Liquid Glass על במה כהה בצבעי המותג.
 *
 * בהשראת רפרנסי "Login form V7" ו-"Glassy login form V2": רקע עמוק עם
 * אורות צבעוניים מטושטשים, וכרטיס זכוכית חלבי שמרחף מעליו עם הדגשת
 * קצה עליונה. הלוגיקה של הטפסים לא נוגעת — רק העטיפה הוויזואלית.
 */
export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="auth-stage relative isolate -mt-px flex min-h-[calc(100dvh-var(--spacing-header))] items-center justify-center overflow-hidden px-4 pb-32 pt-10 sm:pb-16">
      <div aria-hidden="true" className="pointer-events-none absolute -start-24 top-10 -z-10 h-80 w-80 rounded-full bg-accent-400/45 blur-[90px]" />
      <div aria-hidden="true" className="pointer-events-none absolute -end-20 bottom-10 -z-10 h-96 w-96 rounded-full bg-brand-500/50 blur-[100px]" />
      <div aria-hidden="true" className="auth-sweep pointer-events-none absolute inset-0 -z-10" />

      <div className="auth-card relative w-full max-w-md rounded-[2rem] p-6 sm:p-9">
        {children}
      </div>
    </div>
  );
}
