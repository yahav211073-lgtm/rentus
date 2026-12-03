import Link from "next/link";

type Params = Record<string, string | string[] | undefined>;

/** בונה כתובת לעמוד מסוים ושומר את כל שאר הפרמטרים (מסננים, מיון). */
export function pageHref(basePath: string, params: Params, page: number) {
  const next = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (k === "page" || v == null) continue;
    next.set(k, Array.isArray(v) ? v[0] : v);
  }
  if (page > 1) next.set("page", String(page));
  const qs = next.toString();
  return `${basePath}${qs ? `?${qs}` : ""}`;
}

/**
 * דפדוף משותף ל-/search ולעמודי הקטגוריה.
 *
 * קישורים אמיתיים (<a href>) ולא כפתורים — כדי שהם ייסרקו, ייפתחו
 * בטאב חדש ויעבדו בלי JavaScript. עד כה הרכיב חי רק בתוך /search,
 * ולכן עמוד קטגוריה עם יותר מ-12 חברות הציג את 12 הראשונות בלבד
 * בלי שום דרך להגיע לשאר — למרות שהכותרת ספרה את כולן.
 */
export function Pagination({
  current, total, params, basePath,
}: {
  current: number;
  total: number;
  params: Params;
  basePath: string;
}) {
  if (total <= 1) return null;
  const href = (page: number) => pageHref(basePath, params, page);

  // חלון של עד 5 עמודים סביב הנוכחי, תמיד עם הראשון והאחרון
  const pages = new Set<number>([1, total]);
  for (let p = current - 2; p <= current + 2; p++) {
    if (p >= 1 && p <= total) pages.add(p);
  }
  const list = [...pages].sort((a, b) => a - b);

  const edge =
    "inline-flex h-11 items-center rounded-xs border border-ink-200 bg-white px-4 text-sm font-semibold text-ink-600 transition-colors hover:border-brand-300 hover:text-brand-700";

  return (
    <nav className="mt-10 flex flex-wrap items-center justify-center gap-1.5" aria-label="דפדוף בתוצאות">
      {current > 1 && (
        <Link href={href(current - 1)} rel="prev" className={edge}>
          הקודם
        </Link>
      )}

      {list.map((p, i) => (
        <span key={p} className="flex items-center gap-1.5">
          {i > 0 && list[i - 1] !== p - 1 && (
            <span className="px-1 text-ink-400" aria-hidden="true">…</span>
          )}
          <Link
            href={href(p)}
            aria-label={`עמוד ${p}`}
            aria-current={p === current ? "page" : undefined}
            className={
              p === current
                ? "grid h-11 min-w-11 place-items-center rounded-xs bg-brand-800 px-3 text-sm font-bold text-white"
                : "grid h-11 min-w-11 place-items-center rounded-xs border border-ink-200 bg-white px-3 text-sm font-semibold text-ink-600 transition-colors hover:border-brand-300 hover:text-brand-700"
            }
          >
            {p}
          </Link>
        </span>
      ))}

      {current < total && (
        <Link href={href(current + 1)} rel="next" className={edge}>
          הבא
        </Link>
      )}
    </nav>
  );
}
