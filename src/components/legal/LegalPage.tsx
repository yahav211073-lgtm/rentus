import Link from "next/link";
import { LEGAL_UPDATED } from "@/lib/legal";

/** מעטפת אחידה למסמכים המשפטיים. */
export function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <h1 className="mb-2 font-display text-3xl text-ink-900">{title}</h1>
      <p className="mb-6 text-sm text-ink-600">עודכן לאחרונה: {LEGAL_UPDATED}</p>
      <div className="space-y-7 text-base leading-relaxed text-ink-600">{children}</div>
    </div>
  );
}

export function LegalSection({ title, id, children }: { title: string; id?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-[calc(var(--spacing-header)+16px)] space-y-3">
      <h2 className="text-ink-900">{title}</h2>
      {children}
    </section>
  );
}

export function LegalList({ items }: { items: React.ReactNode[] }) {
  return (
    <ul className="list-outside list-disc space-y-1.5 ps-5">
      {items.map((item, i) => <li key={i}>{item}</li>)}
    </ul>
  );
}

export function LegalLink({ href, children }: { href: string; children: React.ReactNode }) {
  return <Link href={href} className="font-bold text-brand-700 underline underline-offset-2 hover:text-brand-500">{children}</Link>;
}
