import {
  BookOpen, CircleHelp, Heart, Home, Info, LayoutGrid, Megaphone, Newspaper, Phone, Search, type LucideIcon,
} from "lucide-react";

const STAFF_ROLES = ["admin", "moderator", "editor"];

/** לוח הבקרה של המשתמש, לפי התפקיד. */
export function dashboardHrefFor(role: string) {
  return STAFF_ROLES.includes(role) ? "/admin" : "/business/dashboard";
}

export interface NavLink { label: string; href: string; Icon: LucideIcon; desktop?: boolean }

export const NAV_LINKS: NavLink[] = [
  { label: "ראשי", href: "/", Icon: Home },
  { label: "חיפוש חברות", href: "/search", Icon: Search, desktop: true },
  { label: "כל הקטגוריות", href: "/categories", Icon: LayoutGrid },
  { label: "מועדפים", href: "/favorites", Icon: Heart },
  { label: "מדריכים", href: "/blog", Icon: BookOpen, desktop: true },
  { label: "חדשות ההשכרה", href: "/news", Icon: Newspaper, desktop: true },
  { label: "אודות", href: "/about", Icon: Info, desktop: true },
  { label: "צור קשר", href: "/contact", Icon: Phone, desktop: true },
  { label: "שאלות נפוצות", href: "/faq", Icon: CircleHelp },
  { label: "פרסום באתר", href: "/advertise", Icon: Megaphone },
];
