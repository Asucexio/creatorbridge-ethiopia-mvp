import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  BarChart3,
  CalendarCheck,
  Check,
  Compass,
  FileCheck2,
  Link2,
  QrCode,
  ShieldCheck,
  Sparkles,
  Wallet,
} from "lucide-react";
import Logo from "@/components/logo";
import { Badge } from "@/components/ui";

export default function LandingPage() {
  return (
    <div className="min-h-screen overflow-hidden">
      <header className="relative z-20 mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
        <Logo />
        <nav className="hidden items-center gap-7 text-sm font-medium text-ink-600 md:flex">
          <a href="#how" className="hover:text-forest-800">How it works</a>
          <a href="#attribution" className="hover:text-forest-800">Attribution</a>
          <a href="#trust" className="hover:text-forest-800">Trust</a>
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/login" className="btn-ghost btn-sm sm:btn">Sign in</Link>
          <Link href="/register" className="btn-primary btn-sm sm:btn">
            Get started <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </header>

      <section className="relative isolate">
        <div className="absolute inset-x-0 -top-24 -z-10 h-[560px] bg-gradient-to-b from-forest-900 via-forest-800 to-cream-50" />
        <div className="relative mx-auto max-w-7xl px-5 pb-10 pt-12 sm:px-8 sm:pt-20">
          <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_0.95fr]">
            <div className="animate-rise">
              <span className="inline-flex items-center gap-2 rounded-full border border-cream-50/15 bg-cream-50/[0.06] px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-amber-300">
                <Sparkles className="h-3.5 w-3.5" />
                Built for the Ethiopian market · ETB first
              </span>
              <h1 className="mt-5 font-display text-[2.7rem] leading-[1.04] tracking-tight text-cream-50 sm:text-6xl">
                Every birr of influence,
                <span className="block text-amber-400">accounted for.</span>
              </h1>
              <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-cream-100/75">
                CreatorBridge connects Ethiopian brands with verified creators, runs the whole collaboration in one
                workspace, and links creator campaigns to real orders — with transparent, documented attribution rules.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link href="/register" className="btn-amber">
                  Create an account <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/login"
                  className="btn border border-cream-50/20 bg-transparent text-cream-50 hover:bg-cream-50/10"
                >
                  Explore the demo
                </Link>
              </div>
              <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-[11px] text-cream-200/55">
                <span className="inline-flex items-center gap-1.5"><Check className="h-3.5 w-3.5 text-amber-400" /> Demo data included</span>
                <span className="inline-flex items-center gap-1.5"><Check className="h-3.5 w-3.5 text-amber-400" /> No card required</span>
                <span className="inline-flex items-center gap-1.5"><Check className="h-3.5 w-3.5 text-amber-400" /> Brand, creator and admin logins</span>
              </div>
            </div>

            <div className="animate-rise rounded-3xl border border-cream-50/10 bg-cream-50/[0.06] p-2.5 shadow-2xl backdrop-blur">
              <div className="rounded-[1.35rem] bg-cream-50 p-4 sm:p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-ink-400">Holiday Juice Launch</p>
                    <p className="mt-0.5 font-display text-xl text-forest-900">Campaign performance</p>
                  </div>
                  <Badge tone="green"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Live</Badge>
                </div>
                <div className="mt-4 grid grid-cols-3 gap-2">
                  {[
                    { label: "Attributed revenue", value: "ETB 428k", delta: "+18%" },
                    { label: "ROAS", value: "2.4×", delta: "+0.3" },
                    { label: "Attributed orders", value: "96", delta: "+12" },
                  ].map((stat) => (
                    <div key={stat.label} className="rounded-xl border border-stone-200/80 bg-white p-3">
                      <p className="text-[9px] font-semibold uppercase tracking-wide text-ink-400">{stat.label}</p>
                      <p className="mt-1 font-display text-lg text-forest-900">{stat.value}</p>
                      <p className="text-[9px] font-semibold text-emerald-600">{stat.delta} this week</p>
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex h-32 items-end gap-2 rounded-xl border border-stone-200/70 bg-white p-3">
                  {[38, 52, 44, 66, 58, 78, 86, 72, 94, 88, 100, 91].map((height, i) => (
                    <div key={i} className="flex-1 rounded-t-md bg-gradient-to-t from-forest-700 to-forest-500/70" style={{ height: `${height}%`, opacity: 0.45 + i / 24 }} />
                  ))}
                </div>
                <div className="mt-4 space-y-2">
                  {[
                    { name: "Beza Tesfaye", code: "BEZA15", orders: 31, revenue: "ETB 148,200" },
                    { name: "Hana Girma", code: "HANA10", orders: 27, revenue: "ETB 121,500" },
                    { name: "Dawit Mekonnen", code: "DAWIT10", orders: 19, revenue: "ETB 92,400" },
                  ].map((row) => (
                    <div key={row.code} className="flex items-center gap-2.5 rounded-lg border border-stone-100 bg-white px-2.5 py-2">
                      <span className="grid h-6 w-6 place-items-center rounded-full bg-forest-100 text-[9px] font-bold text-forest-800">
                        {row.name.split(" ").map((p) => p[0]).join("")}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-[11px] font-medium text-ink-800">{row.name}</span>
                      <span className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-amber-800">{row.code}</span>
                      <span className="w-14 text-right text-[10px] text-ink-400">{row.orders} orders</span>
                      <span className="w-20 text-right text-[10px] font-semibold text-forest-800">{row.revenue}</span>
                    </div>
                  ))}
                </div>
                <p className="mt-3 text-[9px] leading-relaxed text-ink-400">
                  Attributed sales under rule v1.0. Not proof of causation.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-12 sm:px-8">
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            { value: "Verified", label: "Creator profiles reviewed by the platform team" },
            { value: "One workspace", label: "Brief, book, approve content, track payment status" },
            { value: "Documented", label: "Attribution rules versioned with immutable history" },
          ].map((item) => (
            <div key={item.value} className="card flex items-start gap-3 p-5">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-forest-50 text-forest-700">
                <BadgeCheck className="h-4.5 w-4.5" />
              </span>
              <div>
                <p className="font-display text-lg text-forest-900">{item.value}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-ink-400">{item.label}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section id="how" className="mx-auto max-w-7xl px-5 py-14 sm:px-8">
        <div className="max-w-2xl">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-amber-600">How it works</p>
          <h2 className="mt-2 font-display text-3xl tracking-tight text-forest-900 sm:text-4xl">
            From discovery to attributed revenue, in one flow.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-ink-600">
            The MVP covers the core loop that matters most: find the right creator, agree the work, approve the content,
            record payment status, and connect the campaign to orders.
          </p>
        </div>
        <div className="mt-9 grid gap-5 md:grid-cols-3">
          {[
            {
              step: "01",
              icon: Compass,
              title: "Discover and compare",
              body: "Filter by niche, platform, language, location, price and rating. Compare rate cards and shortlist creators for a campaign.",
            },
            {
              step: "02",
              icon: CalendarCheck,
              title: "Book and run the campaign",
              body: "Send a booking, agree scope and deadlines, chat in context, review deliverables and track each payment milestone.",
            },
            {
              step: "03",
              icon: BarChart3,
              title: "Attribute the sales",
              body: "Every campaign gets tracking links, coupons and QR codes. Import shop orders and see revenue, conversion and ROAS in ETB.",
            },
          ].map((item) => (
            <div key={item.step} className="card group p-6 transition hover:-translate-y-0.5 hover:border-forest-200">
              <div className="flex items-center justify-between">
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-forest-800 text-amber-400">
                  <item.icon className="h-5 w-5" />
                </span>
                <span className="font-display text-2xl text-stone-200 transition group-hover:text-amber-300">{item.step}</span>
              </div>
              <h3 className="mt-5 font-display text-xl text-forest-900">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-500">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="attribution" className="bg-forest-900 py-16">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 sm:px-8 lg:grid-cols-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-amber-400">The differentiator</p>
            <h2 className="mt-2 font-display text-3xl tracking-tight text-cream-50 sm:text-4xl">
              Likes are vanity. Orders are evidence.
            </h2>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-cream-200/70">
              Give each collaboration its own referral link, coupon code and QR code. Import orders from the brand's shop
              as CSV, and the attribution engine matches them using rules you can inspect.
            </p>
            <ul className="mt-6 space-y-3 text-sm text-cream-100/80">
              {[
                "Coupon match first, then last eligible click within 30 days.",
                "Duplicate-safe CSV imports: re-uploading never duplicates an order.",
                "Refunds and cancellations adjust net attributed revenue.",
                "Every attribution keeps its rule version for audit and dispute review.",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-amber-400/15 text-amber-400">
                    <Check className="h-3 w-3" />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
            <Link href="/register" className="btn-amber mt-7">
              See the attribution dashboard <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              { icon: Link2, title: "Tracking links", body: "Unique per booking, with click timestamps." },
              { icon: QrCode, title: "QR codes", body: "Print-ready codes for in-store and events." },
              { icon: FileCheck2, title: "Order import", body: "Column mapping, validation, duplicate detection." },
              { icon: ShieldCheck, title: "Immutable history", body: "Every match is recorded, never overwritten." },
            ].map((item) => (
              <div key={item.title} className="rounded-2xl border border-cream-50/10 bg-cream-50/[0.04] p-5">
                <item.icon className="h-5 w-5 text-amber-400" />
                <p className="mt-3 font-display text-lg text-cream-50">{item.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-cream-200/55">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="trust" className="mx-auto max-w-7xl px-5 py-16 sm:px-8">
        <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-amber-600">Built on trust</p>
            <h2 className="mt-2 font-display text-3xl tracking-tight text-forest-900 sm:text-4xl">
              Verification, audit trails and clear payment status.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-ink-600">
              Admins review creator verification requests. Every sensitive action — verification, payments, disputes and
              permission changes — is written to an audit log so it can be reviewed later.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              {["Creator verification queue", "Manual payment tracking", "Dispute-ready records", "ETB-first"].map((tag) => (
                <span key={tag} className="rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-ink-600">
                  {tag}
                </span>
              ))}
            </div>
          </div>
          <div className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-stone-100 px-5 py-3.5">
              <p className="text-xs font-semibold text-ink-800">Audit trail · latest actions</p>
              <Badge tone="green">Append-only</Badge>
            </div>
            <div className="divide-y divide-stone-100">
              {[
                { actor: "Rahel Admin", action: "Creator verified", detail: "Beza Tesfaye · identity and audience screenshots", time: "2d ago" },
                { actor: "Nahom Tesfaye", action: "Orders imported", detail: "42 orders · 38 attributed under v1.0", time: "2d ago" },
                { actor: "Rahel Admin", action: "Verification requested", detail: "Abel Tadesse · awaiting review", time: "3d ago" },
                { actor: "Eden Yohannes", action: "Payment marked paid", detail: "Hana Girma · ETB 14,000 deposit", time: "4d ago" },
              ].map((row) => (
                <div key={row.action} className="flex items-start gap-3 px-5 py-3.5">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-ink-800">
                      {row.actor} <span className="font-normal text-ink-400">· {row.action}</span>
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-ink-400">{row.detail}</p>
                  </div>
                  <span className="shrink-0 text-[10px] text-ink-400">{row.time}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 pb-16 sm:px-8">
        <div className="relative overflow-hidden rounded-4xl bg-forest-800 px-6 py-12 sm:px-12">
          <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-amber-400/10 blur-2xl" />
          <div className="absolute -bottom-24 right-32 h-64 w-64 rounded-full bg-emerald-400/10 blur-2xl" />
          <div className="relative flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-display text-3xl tracking-tight text-cream-50">See the whole loop working.</h2>
              <p className="mt-2 max-w-lg text-sm text-cream-200/65">
                Sign in with a demo brand, creator or admin account. Seeded campaigns, bookings, orders and attributions
                are ready to explore.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href="/login" className="btn-amber">Open the demo <ArrowRight className="h-4 w-4" /></Link>
              <Link href="/register" className="btn border border-cream-50/20 bg-transparent text-cream-50 hover:bg-cream-50/10">
                Create account
              </Link>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-stone-200/70">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-5 py-8 text-xs text-ink-400 sm:flex-row sm:items-center sm:px-8">
          <Logo size="sm" />
          <p>Creator marketplace and influencer marketing analytics for Ethiopia. MVP · ETB · English.</p>
          <p>Attribution shows attributed sales, not proven causation.</p>
        </div>
      </footer>
    </div>
  );
}
