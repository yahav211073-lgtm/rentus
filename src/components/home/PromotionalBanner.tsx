import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";

/** באנר תמונה רחב ונמוך: צילום, כותרת קצרה וכפתור פעולה עגול. */
export function PromotionalBanner({
  title, imageUrl, href, actionLabel, heading = false,
}: {
  title: React.ReactNode;
  imageUrl: string;
  href: string;
  actionLabel: string;
  /** הכותרת היא ה-H1 של העמוד */
  heading?: boolean;
}) {
  const Title = heading ? "h1" : "p";
  return (
    <Link
      href={href}
      aria-label={actionLabel}
      className={cn("group relative isolate flex h-[7.75rem] overflow-hidden rounded-[var(--radius-banner)] bg-navy-deep transition-transform active:scale-[0.985] sm:h-44", heading && "lg:h-[17.5rem]")}
    >
      <Image
        src={imageUrl} alt="" fill preload={heading} sizes="(max-width: 1024px) 100vw, 1100px"
        className="-z-10 object-cover object-[50%_55%] transition-transform duration-700 ease-[var(--ease-out-quint)] group-hover:scale-[1.02]"
      />
      <span className="absolute inset-0 -z-10 bg-gradient-to-l from-black/75 via-black/35 to-transparent" aria-hidden="true" />
      <Title className="self-center ps-4 text-[1.25rem] font-bold leading-[1.25] text-white sm:ps-8 sm:text-3xl lg:text-4xl">
        {title}
      </Title>
      <span
        className="absolute bottom-3 end-3 grid h-11 w-11 place-items-center rounded-full bg-white text-ink-900 transition-transform duration-300 group-hover:-translate-x-0.5 sm:bottom-5 sm:end-5 sm:h-13 sm:w-13"
        aria-hidden="true"
      >
        <ArrowLeft className="h-5 w-5" strokeWidth={2.4} />
      </span>
    </Link>
  );
}
