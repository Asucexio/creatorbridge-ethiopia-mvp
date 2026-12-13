import Link from "next/link";
import type { ReactNode } from "react";
import { Bell } from "lucide-react";
import Logo from "@/components/logo";
import { Avatar } from "@/components/ui";
import { MobileNavLink, NavLink, type NavItem } from "@/components/nav-link";
import { logoutAction } from "@/actions/auth";

export type ShellUser = {
  id: string;
  name: string;
  email: string;
  role: string;
  organizationName?: string | null;
  creatorId?: string | null;
};

const brandNav: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: "dashboard", exact: true },
  { href: "/creators", label: "Discover creators", icon: "discover" },
  { href: "/campaigns", label: "Campaigns", icon: "campaigns" },
  { href: "/bookings", label: "Bookings", icon: "bookings" },
  { href: "/deliverables", label: "Deliverables", icon: "deliverables" },
  { href: "/payments", label: "Payments", icon: "payments" },
  { href: "/attribution", label: "Attribution", icon: "attribution" },
  { href: "/analytics", label: "Analytics", icon: "analytics" },
  { href: "/shortlists", label: "Shortlists", icon: "users" },
];

const creatorNav: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: "dashboard", exact: true },
  { href: "/bookings", label: "My bookings", icon: "bookings" },
  { href: "/deliverables", label: "Deliverables", icon: "deliverables" },
  { href: "/payments", label: "Earnings", icon: "payments" },
  { href: "/attribution", label: "My tracking links", icon: "attribution" },
];

const adminNav: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: "dashboard", exact: true },
  { href: "/admin/verification", label: "Verification queue", icon: "verification" },
  { href: "/admin/users", label: "Accounts", icon: "users" },
  { href: "/admin/audit", label: "Audit log", icon: "audit" },
  { href: "/campaigns", label: "All campaigns", icon: "campaigns" },
  { href: "/attribution", label: "Attribution data", icon: "attribution" },
];

export default function AppShell({
  user,
  unreadCount,
  children,
}: {
  user: ShellUser;
  unreadCount: number;
  children: ReactNode;
}) {
  const nav = user.role === "CREATOR" ? creatorNav : user.role === "ADMIN" ? adminNav : brandNav;
  const roleLabel = user.role === "BRAND" ? "Brand workspace" : user.role === "CREATOR" ? "Creator studio" : "Platform admin";
  const profileHref = user.creatorId ? `/creators/${user.creatorId}` : "/dashboard";

  return (
    <div className="min-h-screen bg-cream-50">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col bg-forest-900 px-4 pb-4 pt-5 lg:flex">
        <div className="px-2">
          <Logo light />
        </div>
        <p className="mt-5 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-cream-200/35">{roleLabel}</p>
        <nav className="mt-2 flex flex-1 flex-col gap-1 overflow-y-auto scrollbar-thin pr-1">
          {nav.map((item) => (
            <NavLink key={item.href} item={item} />
          ))}
          {user.role === "CREATOR" && user.creatorId ? (
            <NavLink item={{ href: `/creators/${user.creatorId}`, label: "My public profile", icon: "settings" }} />
          ) : null}
        </nav>

        <div className="mb-3 rounded-xl border border-cream-50/10 bg-cream-50/[0.04] p-3">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-amber-400/90">Attribution rule</p>
          <p className="mt-1 text-[11px] leading-relaxed text-cream-200/55">
            v1.0 · coupon first, then last click within 30 days.
          </p>
          <p className="mt-1.5 text-[10px] leading-relaxed text-cream-200/35">
            Attributed sales, not proof of causation.
          </p>
        </div>

        <div className="flex items-center gap-2.5 rounded-xl bg-cream-50/[0.06] p-2.5">
          <Avatar name={user.name} tone={user.role === "CREATOR" ? "amber" : user.role === "ADMIN" ? "clay" : "forest"} size="sm" />
          <div className="min-w-0 flex-1">
            <Link href={profileHref} className="block truncate text-xs font-semibold text-cream-50 hover:underline">
              {user.name}
            </Link>
            <p className="truncate text-[10px] text-cream-200/45">{user.organizationName ?? user.email}</p>
          </div>
          <form action={logoutAction}>
            <button
              type="submit"
              title="Sign out"
              className="grid h-7 w-7 place-items-center rounded-lg text-cream-200/40 transition hover:bg-cream-50/10 hover:text-cream-50"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" strokeLinecap="round" />
                <path d="m16 17 5-5-5-5M21 12H9" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </form>
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 border-b border-stone-200/70 bg-cream-50/90 backdrop-blur-md">
          <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
            <div className="lg:hidden">
              <Logo size="sm" />
            </div>
            <div className="hidden items-center gap-2 text-xs text-ink-400 lg:flex">
              <span className="inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              Staging demo · ETB · English
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/notifications"
                className="relative grid h-9 w-9 place-items-center rounded-xl border border-stone-200 bg-white text-ink-600 transition hover:border-forest-300 hover:text-forest-800"
                title="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 ? (
                  <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-clay-500 px-1 text-[9px] font-bold text-white">
                    {unreadCount}
                  </span>
                ) : null}
              </Link>
              <Link href={profileHref} className="hidden items-center gap-2 rounded-xl border border-stone-200 bg-white py-1.5 pl-1.5 pr-3 sm:flex">
                <Avatar name={user.name} tone={user.role === "CREATOR" ? "amber" : user.role === "ADMIN" ? "clay" : "forest"} size="xs" />
                <span className="text-xs font-semibold text-ink-800">{user.name.split(" ")[0]}</span>
              </Link>
            </div>
          </div>
          <div className="flex gap-2 overflow-x-auto px-4 pb-3 scrollbar-thin lg:hidden">
            {nav.map((item) => (
              <MobileNavLink key={item.href} item={item} />
            ))}
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
