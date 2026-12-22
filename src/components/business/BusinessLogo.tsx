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
  const url = src || DEFAULT_BUSINESS_LOGO;
  return (
    /* relative + img אבסולוטי ולא grid: בתוך grid השורה נמתחת לגובה
       הטבעי של הקובץ והלוגו נחתך במקום להיכנס למסגרת.
       שתי שכבות: רקע מטושטש מאותה תמונה (ממלא את המסגרת בצבעי הלוגו
       במקום פסים לבנים), ומעליו הלוגו החד, ממורכז ושלם. */
    <span className={cn("relative block overflow-hidden bg-white", className)}>
      {!isDefault && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={url}
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
          className="absolute inset-0 h-full w-full scale-125 object-cover opacity-40 blur-2xl"
        />
      )}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={url}
        alt={isDefault ? "" : `הלוגו של ${name}`}
        loading="lazy"
        decoding="async"
        className={cn("absolute inset-0 m-auto h-full w-full object-contain object-center p-3", imgClassName)}
      />
    </span>
  );
}
