import { SectionHeader } from "@/components/home/SectionHeader";
import { CompanyCarousel } from "@/components/company/CompanyCarousel";
import type { CategorySection } from "@/lib/repo/businesses";

export function CategoryCompanySection({ section, half }: { section: CategorySection; half?: boolean }) {
  const { category, businesses } = section;
  return (
    <section aria-labelledby={`cat-${category.id}`}>
      <SectionHeader id={`cat-${category.id}`} title={category.name} href={`/category/${category.slug}`} linkLabel="הצגת הכל" />
      <CompanyCarousel id={`cat-${category.slug}`} businesses={businesses} half={half} ariaLabel={`חברות בתחום ${category.name}`} />
    </section>
  );
}
