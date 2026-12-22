import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Heart } from "lucide-react";
import { CompanyListCard } from "@/components/company/CompanyListCard";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { getCurrentUser } from "@/lib/auth";
import { getFavoriteBusinesses } from "@/lib/repo/favorites";

export const metadata: Metadata = { title: "המועדפים שלי", robots: { index: false } };

export default async function FavoritesPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/favorites");
  const businesses = await getFavoriteBusinesses(user.id);

  return (
    <div className="mx-auto min-h-[60vh] max-w-[1440px] px-4 pb-14 pt-4 sm:px-6 lg:px-8 lg:pt-8">
      <h1 className="mb-3 text-[1.375rem] text-ink-900 lg:mb-5 lg:text-3xl">המועדפים שלי</h1>
      {businesses.length === 0 ? (
        <EmptyState
          className="bg-white"
          icon={<Heart className="h-6 w-6" />}
          title="עדיין לא שמרתם חברות"
          description="לחיצה על הלב בכרטיס חברה תשמור אותה כאן."
          action={<ButtonLink href="/search" variant="accent" size="md">לכל החברות</ButtonLink>}
        />
      ) : (
        <ul className="grid gap-3 md:grid-cols-2 lg:gap-4 xl:grid-cols-3">
          {businesses.map((b) => <li key={b.id}><CompanyListCard business={b} /></li>)}
        </ul>
      )}
    </div>
  );
}
