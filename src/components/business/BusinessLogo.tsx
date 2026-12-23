import { imageUrl } from "@/lib/image-url";
import { DEFAULT_BUSINESS_LOGO } from "@/lib/brand-assets";
import { cn } from "@/lib/utils";

/**
 * לוגו של חברה במסגרת עקבית.
 *
 * object-contain עם מרווח פנימי, על רקע לבן: לוגו רחב, מרובע או שקוף
 * נכנס שלם בלי חיתוך ובלי להיצמד לשוליים. כשאין לוגו מוצג הסמל של
 * Rentus מאותו נכס משותף (DEFAULT_BUSINESS_LOGO), ולוגו שיועלה בהמשך
 * פשוט תופס את מקומו.
 */
export function BusinessLogo({
  src, name, className, imgClassName,
}: {
  src?: string | null;
  name: string;
  className?: string;
  imgClassName?: string;
}) {
  const isDefault = !src;
  return (
    /* relative + img אבסולוטי ולא grid: בתוך grid השורה נמתחת לגובה
       הטבעי של הקובץ (512px) והלוגו נחתך במקום להיכנס למסגרת. */
    <span className={cn("relative block overflow-hidden bg-white", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src ? imageUrl(src, 384) : DEFAULT_BUSINESS_LOGO}
        alt={isDefault ? "" : `הלוגו של ${name}`}
        loading="lazy"
        decoding="async"
        className={cn("absolute inset-0 h-full w-full object-contain", imgClassName)}
      />
    </span>
  );
}
