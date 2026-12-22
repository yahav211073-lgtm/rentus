import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * שמירה והסרה של חברה מהמועדפים.
 *
 * הכתיבה בלקוח של המשתמש, כך שמדיניות favorites_own היא שאוכפת בעלות —
 * user_id נלקח מהסשן ולעולם לא מגוף הבקשה.
 */
const Schema = z.object({ businessId: z.uuid(), saved: z.boolean() });

export async function POST(request: Request) {
  const parsed = Schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "בקשה לא תקינה" }, { status: 400 });

  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ error: "השירות אינו זמין כרגע." }, { status: 503 });

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "כדי לשמור חברה צריך להתחבר." }, { status: 401 });

  const { businessId, saved } = parsed.data;
  const row = { user_id: user.id, business_id: businessId };
  const { error } = saved
    ? await supabase.from("favorites").upsert(row, { onConflict: "user_id,business_id", ignoreDuplicates: true })
    : await supabase.from("favorites").delete().match(row);

  if (error) {
    console.error("[favorites] write failed:", error.code, error.message);
    return NextResponse.json({ error: "השמירה נכשלה. נסו שוב." }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
