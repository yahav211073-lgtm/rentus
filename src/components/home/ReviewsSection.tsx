import Link from "next/link";
import { ChevronLeft, PenLine, Star } from "lucide-react";
import { ReviewsCarousel } from "@/components/home/ReviewsCarousel";
import { SectionHeader } from "@/components/home/SectionHeader";
import { getApprovedTestimonials, getTestimonialStats } from "@/lib/repo/testimonials";
import { formatNumber } from "@/lib/utils";

/**
 * ביקורות על האתר, בגרסה קומפקטית.
 *
 * מרונדר גם בלי ביקורות: כאן יושבת הכניסה לכתיבת ביקורת, ובלעדיה אף
 * אחד לא יכול לכתוב את הראשונה. הציון והכמות נספרים מהמסד.
 */
export async function ReviewsSection() {
  const [reviews, stats] = await Promise.all([getApprovedTestimonials(12), getTestimonialStats()]);

  return (
    <section aria-labelledby="site-reviews">
      <SectionHeader id="site-reviews" title="מה אומרים עלינו" />
      <Link href="/review" className="surface-card flex items-center gap-3.5 px-4 py-3.5 transition-shadow hover:shadow-[var(--shadow-card-hover)]">
        {stats.count > 0 ? (
          <span className="flex shrink-0 items-center gap-1.5 text-2xl font-bold tabular-nums text-ink-900">
            {stats.avg.toFixed(1)}
            <Star className="h-5 w-5 fill-gold-400 text-gold-400" aria-hidden="true" />
          </span>
        ) : (
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-accent-50 text-accent-600">
            <PenLine className="h-5 w-5" aria-hidden="true" />
          </span>
        )}
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-bold text-ink-900">השתמשתם באתר? כתבו ביקורת</span>
          <span className="block text-xs text-ink-600">
            {stats.count > 0 ? `מבוסס על ${formatNumber(stats.count)} ביקורות` : "עדיין אין ביקורות. תהיו הראשונים"}
          </span>
        </span>
        <ChevronLeft className="h-5 w-5 shrink-0 text-ink-500" aria-hidden="true" />
      </Link>
      {reviews.length > 0 && <div className="mt-4"><ReviewsCarousel reviews={reviews} /></div>}
    </section>
  );
}
