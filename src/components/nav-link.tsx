"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  CalendarCheck,
  ClipboardCheck,
  Compass,
  LayoutDashboard,
  ListChecks,
  Megaphone,
  ScrollText,
  Settings,
  ShieldCheck,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";

export type NavIcon =
  | "analytics"
  | "bookings"
  | "deliverables"
  | "discover"
  | "dashboard"
  | "attribution"
  | "campaigns"
  | "audit"
  | "settings"
  | "verification"
  | "users"
  | "payments";

export type NavItem = { href: string; label: string; icon: NavIcon; exact?: boolean };

const icons: Record<NavIcon, LucideIcon> = {
  analytics: BarChart3,
  bookings: CalendarCheck,
  deliverables: ClipboardCheck,
  discover: Compass,
  dashboard: LayoutDashboard,
  attribution: ListChecks,
  campaigns: Megaphone,
  audit: ScrollText,
  settings: Settings,
  verification: ShieldCheck,
  users: Users,
  payments: Wallet,
};

export function NavLink({ item }: { item: NavItem }) {
  const pathname = usePathname();
  const active = item.exact
    ? pathname === item.href
    : pathname === item.href || pathname.startsWith(`${item.href}/`);
  const Icon = icons[item.icon];

  return (
    <Link
      href={item.href}
      className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
        active
          ? "bg-cream-50/10 text-cream-50 ring-1 ring-inset ring-cream-50/10"
          : "text-cream-200/65 hover:bg-cream-50/5 hover:text-cream-50"
      }`}
    >
      <Icon
        className={`h-[17px] w-[17px] shrink-0 transition ${active ? "text-amber-400" : "text-cream-200/45 group-hover:text-cream-200/80"}`}
        strokeWidth={1.9}
      />
      <span className="truncate">{item.label}</span>
      {active ? <span className="ml-auto h-1.5 w-1.5 rounded-full bg-amber-400" /> : null}
    </Link>
  );
}

export function MobileNavLink({ item }: { item: NavItem }) {
  const pathname = usePathname();
  const active = item.exact
    ? pathname === item.href
    : pathname === item.href || pathname.startsWith(`${item.href}/`);
  const Icon = icons[item.icon];
  return (
    <Link
      href={item.href}
      className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
        active ? "bg-forest-800 text-cream-50" : "bg-white text-ink-600 ring-1 ring-stone-200"
      }`}
    >
      <Icon className="h-3.5 w-3.5" />
      {item.label}
    </Link>
  );
}
