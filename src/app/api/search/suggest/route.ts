import { NextResponse } from "next/server";
import { suggestBusinesses } from "@/lib/repo/search";

/** הצעות חברות לשורת החיפוש. קטגוריות וערים מסוננות בלקוח — הן כבר שם. */
export async function GET(request: Request) {
  const q = (new URL(request.url).searchParams.get("q") ?? "").trim().slice(0, 60);
  if (q.length < 2) return NextResponse.json({ items: [] });
  return NextResponse.json(
    { items: await suggestBusinesses(q) },
    { headers: { "Cache-Control": "public, max-age=60, s-maxage=300" } },
  );
}
