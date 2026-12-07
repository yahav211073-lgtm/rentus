import type { Metadata } from "next";
import { getCategoriesWithCounts } from "@/lib/repo/categories";
import { CategoryCarousel } from "@/components/categories/CategoryCarousel";
import { CategoryGridSearch } from "@/components/categories/CategoryGridSearch";
import { InteriorHero } from "@/components/layout/InteriorHero";
import { AdSlot } from "@/components/home/AdSlot";
import { AdRequestForm } from "@/components/ads/AdRequestForm";
import { getActiveAds } from "@/lib/repo/ads";

export const metadata: Metadata = {
  title: "כל הקטגוריות",
  description: "כל תחומי ההשכרה — לפי קטגוריה ראשית ותת-קטגוריה.",
  alternates: { canonical: "/categories" },
};

export default async function CategoriesPage() {
  const [categories, ads] = await Promise.all([
    getCategoriesWithCounts(),
    getActiveAds(),
  ]);

  const adTop = ads.banners.find((b) => b.placementKey === "categories_top" && b.isActive);

  // שטוח: קטגוריות-אב ותתי-קטגוריות באותה רשימה, כדי שהחיפוש
  // והסליידר יתייחסו לכולן באותה מידה — לא רק לשלוש קטגוריות-האב.
  const flat = categories.flatMap((c) => [
    { ...c, parentName: null as string | null },
    ...(c.children ?? []).map((k) => ({ ...k, parentName: c.name })),
  ]).map((c) => ({
    id: c.id,
    slug: c.slug,
    name: c.name,
    imageUrl: c.imageUrl,
    icon: c.icon,
    businessCount: c.businessCount ?? 0,
    parentName: c.parentName,
  }));

  return (
    <div className="pb-20">
      <InteriorHero
        eyebrow="כל התחומים במקום אחד"
        title="כל הקטגוריות"
        description="דפדפו בין הקטגוריות הפעילות במערכת ומצאו חברות, ציוד ופתרונות בכל הארץ."
        action={{ label: "לחיפוש מתקדם", href: "/search" }}
        compact
      />

      {/* כמו בהדמיה: חיפוש קטגוריה ורשת מיד מתחת לכותרת. */}
      <div className="mx-auto max-w-[1480px] px-4 pt-2 sm:px-6 lg:px-8">
        <CategoryGridSearch items={flat} />
      </div>

      {/* משבצת הפרסום אחרי הרשת — גלוי מספיק כדי להימכר, בלי לדחוק
          את הקטגוריות מתחת לקיפול. */}
      <div className="mx-auto max-w-[1480px] px-4 pt-10 sm:px-6 lg:px-8">
        <AdSlot banner={adTop} variant="wide" />
      </div>

      <div className="mx-auto mb-4 hidden max-w-[1100px] px-4 pt-14 sm:px-6 lg:block lg:px-8">
        <CategoryCarousel items={flat} />
      </div>

      <div className="mx-auto mt-14 max-w-2xl px-4 sm:px-6">
        <AdRequestForm defaultPlacement="באנר בעמוד הקטגוריות" />
      </div>
    </div>
  );
}
