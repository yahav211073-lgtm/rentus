import { Activity } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getDashboard } from "@/lib/admin/dashboard";
import { resolveRange } from "@/lib/admin/range";
import { DashboardView } from "@/components/admin/DashboardView";
import { Card, EmptyState } from "@/components/admin/ui";

export const metadata = { title: "סקירה כללית", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminDashboardPage({
  searchParams,
}: { searchParams: Promise<{ range?: string; from?: string; to?: string }> }) {
  const sp = await searchParams;
  const range = resolveRange(sp.range, sp.from, sp.to);
  const sb = await createSupabaseServerClient();
  if (!sb) {
    return <Card><EmptyState icon={Activity} title="אין חיבור למסד הנתונים">בדקו את משתני הסביבה של Supabase.</EmptyState></Card>;
  }
  return <DashboardView d={await getDashboard(sb, range)} range={range} />;
}
