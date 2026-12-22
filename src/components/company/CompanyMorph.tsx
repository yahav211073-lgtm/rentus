"use client";

import { useEffect, useRef, useState, ViewTransition, type ReactNode } from "react";

/** הכרטיס האחרון שנלחץ. רק לו יש שם, כי שם מעבר חייב להיות ייחודי בעמוד
 *  ואותה חברה יכולה להופיע בכמה קרוסלות. */
let disarm: (() => void) | null = null;

/**
 * תמונת כרטיס שגדלה לתמונה הראשית של עמוד החברה. השם ניתן ברגע הלחיצה,
 * והצד השני הוא ViewTransition באותו שם ב-business/[slug]/page.tsx.
 */
export function CompanyMorph({ slug, className, children }: { slug: string; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    const card = ref.current?.closest("article");
    if (!card) return;
    const off = () => setArmed(false);
    const arm = () => {
      if (disarm !== off) disarm?.();
      disarm = off;
      setArmed(true);
    };
    card.addEventListener("pointerdown", arm);
    card.addEventListener("focusin", arm);
    return () => {
      card.removeEventListener("pointerdown", arm);
      card.removeEventListener("focusin", arm);
      if (disarm === off) disarm = null;
    };
  }, []);

  return (
    <ViewTransition name={armed ? `company-${slug}` : undefined} share="company-morph" default="none">
      <div ref={ref} className={className}>{children}</div>
    </ViewTransition>
  );
}
