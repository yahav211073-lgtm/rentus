import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, Megaphone } from "lucide-react";
import { BadgeCheck, ShieldCheck, Star, Truck } from "lucide-react";
import { SearchBar } from "@/components/search/SearchBar";
import { AdSlot } from "@/components/home/AdSlot";
import type { Banner, Category } from "@/types/domain";
import type { SimpleCity } from "@/lib/repo/taxonomy";

/**
 * ההירו של עמוד הבית.
 *
 * פס ההירו מגיע מההדמיה עם הבאנרים בצדדים: שלוש עמודות — משבצת
 * פרסום, במה כהה, משבצת פרסום. המשבצות משתמשות באותם מפתחות מיקום
 * (side_start / side_end) שהאדמין כבר מנהל, כך שבאנר שהועלה שם
 * מופיע כאן בלי הגדרה נוספת.
 *
 * כשאין באנר פעיל העמודה לא מרונדרת בכלל והבמה נמתחת על כל הרוחב.
 * מסגרת אפורה עם "מקום לפרסום" הייתה גורמת לאתר להיראות כמו תבנית
 * שלא מולאה — זו אותה החלטה שכבר מתועדת ב-AdSlot.
 *
 * אין כאן אנימציית כניסה, ולכן גם אין "use client": תוכן ההירו הוא
 * ה-LCP של העמוד. פייד-אין שמתחיל מ-opacity:0 אומר שהכותרת לא קיימת
 * עד שה-JS עולה ורץ, ובלשונית מווסתת הוא פשוט נתקע באמצע.
 */

const TRUST = [
  { Icon: BadgeCheck,  label: "עשרות חברות" },
  { Icon: ShieldCheck, label: "מחירים משתלמים" },
  { Icon: Truck,       label: "שירות בפריסה ארצית" },
  { Icon: Star,        label: "ציוד מבוטח" },
];

export function Hero({
  categories, cities, imageUrl, adStart, adEnd,
}: {
  categories: Category[];
  cities: SimpleCity[];
  imageUrl: string;
  adStart?: Banner;
  adEnd?: Banner;
}) {
  return (
    <section className="pt-3 sm:pt-6">
      <div className="mx-auto max-w-[1480px] px-4 sm:px-6 lg:px-8">
        <div className="grid gap-4 xl:grid-cols-[160px_minmax(0,1fr)_160px]">
          <AdSlot banner={adStart} className="hidden xl:block" />

          {/* הבמה: בהירה וטיפוגרפית (בהשראת ההירו של Yelp/Houzz) — כותרת
              גדולה, חיפוש גדול, ותמונה בצורת קשת בצד בדסקטופ. */}
          <div className="relative isolate overflow-hidden rounded-[2rem] bg-white shadow-[0_30px_70px_-40px_rgb(12_29_64/0.35)] ring-1 ring-white">
            <div aria-hidden="true" className="pointer-events-none absolute -end-24 -top-24 h-72 w-72 rounded-full bg-brand-100/70 blur-3xl" />
            <div aria-hidden="true" className="pointer-events-none absolute -bottom-28 start-10 h-64 w-64 rounded-full bg-accent-100/60 blur-3xl" />

            <div className="relative grid items-center gap-8 px-5 pb-6 pt-8 sm:px-10 sm:pb-10 sm:pt-12 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-12 lg:px-14 lg:py-14">
              <div>
                <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1.5 text-xs font-bold text-brand-700">
                  <BadgeCheck className="h-4 w-4" aria-hidden="true" />
                  האינדקס המוביל להשכרות בישראל
                </p>
                <h1 className="font-display text-[2.6rem] leading-[1.05] tracking-tight text-ink-900 sm:text-6xl lg:text-7xl">
                  מוצאים את
                  <br />
                  <span className="text-accent-500">מי שמשכיר</span>
                  <br />
                  בדיוק מה שצריך
                </h1>
                <p className="mt-4 max-w-md text-base text-ink-500 sm:text-lg">
                  השוואה בין חברות, דירוגים אמיתיים ופנייה ישירה — בלי עמלות ובלי להשאיר פרטים.
                </p>

                <div className="mt-6 sm:mt-8">
                  <SearchBar variant="hero" categories={categories} cities={cities} />
                </div>

                <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2">
                  {TRUST.map(({ Icon, label }) => (
                    <li key={label} className="inline-flex items-center gap-2 text-sm font-semibold text-ink-600">
                      <Icon className="h-4 w-4 shrink-0 text-brand-600" strokeWidth={2} aria-hidden="true" />
                      {label}
                    </li>
                  ))}
                </ul>
              </div>

              {/* תמונה בצורת קשת — דסקטופ בלבד, כדי שהמובייל יישאר מהיר */}
              <div className="relative hidden lg:block">
                <div className="relative aspect-[4/5] overflow-hidden rounded-t-[999px] rounded-b-[2rem] shadow-[0_30px_60px_-30px_rgb(12_29_64/0.5)]">
                  <Image src={imageUrl} alt="" fill priority sizes="480px" className="object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-brand-950/40 to-transparent" aria-hidden="true" />
                </div>
              </div>
            </div>
          </div>

          <Link
            href="/advertise"
            className="cta-outline -mt-1 flex min-h-12 items-center gap-3 rounded-2xl px-4 text-base font-bold text-brand-900 sm:hidden"
          >
            <Megaphone className="h-5 w-5 shrink-0 text-accent-600" strokeWidth={2.2} aria-hidden="true" />
            <span className="flex-1">יש לכם מודעה לפרסם?</span>
            <ChevronLeft className="h-5 w-5 shrink-0 text-accent-600" aria-hidden="true" />
          </Link>

          <AdSlot banner={adEnd} className="hidden xl:block" />
        </div>
      </div>
    </section>
  );
}
