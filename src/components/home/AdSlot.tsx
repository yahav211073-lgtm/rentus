import { BannerCard } from "@/components/home/BannerCard";
import { HouseAd } from "@/components/ads/HouseAd";
import { CompactAdStrip } from "@/components/ads/CompactAdStrip";
import { cn } from "@/lib/utils";
import type { Banner } from "@/types/domain";

/**
 * משבצת פרסום בזרימת העמוד.
 *
 * כשאין באנר פעיל עם קריאייטיב, המשבצת לא נעלמת אלא מציגה את
 * קריאייטיב הבית של רנטוס ("יש לכם מודעה לפרסם?"). בעל האתר מחליף
 * אותו בקריאייטיב של מפרסם דרך הניהול — כלומר כל משבצת מוכרת את
 * עצמה כל עוד היא לא נמכרה.
 */
export function AdSlot({
  banner,
  variant = "square",
  className,
  mobileCompact = false,
}: {
  banner?: Banner;
  variant?: "square" | "wide" | "compact";
  className?: string;
  /** מתחת ל-lg: באנר אמיתי מוצג כמלבן נמוך שנפתח לחלון, ובלי באנר
   *  מוצגת הזמנה לפרסם באותו גובה. */
  mobileCompact?: boolean;
}) {
  if (mobileCompact) {
    if (!banner?.assetUrl) return (
      <>
        <HouseAd variant="compact" className="lg:hidden" />
        <HouseAd variant={variant} className={cn("hidden lg:flex", className)} />
      </>
    );
    return (
      <>
        <CompactAdStrip banner={banner} className="lg:hidden" />
        <BannerCard banner={banner} compact={variant === "compact"} className={cn("hidden lg:block", className)} />
      </>
    );
  }
  if (!banner?.assetUrl) return <HouseAd variant={variant} className={className} />;
  return <BannerCard banner={banner} compact={variant === "compact"} className={className} />;
}
