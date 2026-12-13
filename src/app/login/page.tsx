import Link from "next/link";
import { ArrowLeft, ArrowRight, BadgeCheck, ShieldCheck, Sparkles } from "lucide-react";
import Logo from "@/components/logo";
import { loginAction } from "@/actions/auth";

export const metadata = { title: "Sign in" };

const demos = [
  {
    role: "Brand",
    email: "brand@ethiofresh.et",
    name: "Nahom · EthioFresh Foods",
    description: "Campaigns, bookings, orders and analytics",
    tone: "bg-forest-50 text-forest-800",
  },
  {
    role: "Creator",
    email: "beza@creatorbridge.et",
    name: "Beza Tesfaye",
    description: "Bookings, deliverables and earnings",
    tone: "bg-amber-100 text-amber-800",
  },
  {
    role: "Admin",
    email: "admin@creatorbridge.et",
    name: "Rahel · Platform admin",
    description: "Verification queue and audit log",
    tone: "bg-clay-100 text-clay-600",
  },
];

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_0.95fr]">
      <div className="relative hidden overflow-hidden bg-forest-900 px-10 py-10 lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -left-20 top-24 h-72 w-72 rounded-full bg-amber-400/10 blur-3xl" />
        <div className="absolute -bottom-20 right-0 h-72 w-72 rounded-full bg-emerald-400/10 blur-3xl" />
        <div className="relative">
          <Logo light />
        </div>
        <div className="relative max-w-md">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-amber-400">Creator marketplace + attribution</p>
          <h1 className="mt-3 font-display text-4xl leading-tight text-cream-50">
            The collaboration workspace Ethiopian brands and creators actually need.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-cream-200/65">
            Verified profiles, transparent ETB rate cards, structured bookings, deliverable approvals, payment tracking
            and sales attribution in one place.
          </p>
          <div className="mt-7 space-y-3">
            {[
              { icon: BadgeCheck, text: "Verification and admin review built in" },
              { icon: Sparkles, text: "Coupon, link and QR attribution with rule v1.0" },
              { icon: ShieldCheck, text: "Organization-level data isolation" },
            ].map((item) => (
              <div key={item.text} className="flex items-center gap-2.5 text-sm text-cream-100/75">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-cream-50/[0.06] text-amber-400">
                  <item.icon className="h-4 w-4" />
                </span>
                {item.text}
              </div>
            ))}
          </div>
        </div>
        <p className="relative text-[11px] text-cream-200/35">
          Demo environment · seeded data · attribution is not proof of causation.
        </p>
      </div>

      <div className="flex flex-col px-5 py-6 sm:px-10 lg:px-14">
        <div className="flex items-center justify-between">
          <div className="lg:hidden">
            <Logo size="sm" />
          </div>
          <Link href="/" className="ml-auto inline-flex items-center gap-1.5 text-xs font-semibold text-ink-400 hover:text-forest-800">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to site
          </Link>
        </div>

        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-8">
          <h2 className="font-display text-3xl tracking-tight text-forest-900">Welcome back</h2>
          <p className="mt-1.5 text-sm text-ink-400">Sign in to your CreatorBridge workspace.</p>

          {error ? (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          ) : null}

          <form action={loginAction} className="mt-6 space-y-4">
            <div>
              <label htmlFor="email" className="label">Email address</label>
              <input id="email" name="email" type="email" autoComplete="email" required className="input" placeholder="you@company.et" />
            </div>
            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="password" className="label mb-0">Password</label>
                <span className="text-[11px] text-ink-400">Demo password: demo1234</span>
              </div>
              <input id="password" name="password" type="password" autoComplete="current-password" required className="input mt-1.5" placeholder="••••••••" />
            </div>
            <button type="submit" className="btn-primary w-full">
              Sign in <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="my-6 flex items-center gap-3">
            <span className="h-px flex-1 bg-stone-200" />
            <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-ink-400">Or try a demo account</span>
            <span className="h-px flex-1 bg-stone-200" />
          </div>

          <div className="space-y-2">
            {demos.map((demo) => (
              <form key={demo.email} action={loginAction}>
                <input type="hidden" name="email" value={demo.email} />
                <input type="hidden" name="password" value="demo1234" />
                <button
                  type="submit"
                  className="group flex w-full items-center gap-3 rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-left transition hover:border-forest-300 hover:bg-forest-50/40"
                >
                  <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg text-[10px] font-bold uppercase ${demo.tone}`}>
                    {demo.role.slice(0, 4)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-semibold text-ink-800">{demo.name}</span>
                    <span className="block truncate text-[11px] text-ink-400">{demo.description}</span>
                  </span>
                  <ArrowRight className="h-4 w-4 text-ink-300 transition group-hover:translate-x-0.5 group-hover:text-forest-700" />
                </button>
              </form>
            ))}
          </div>

          <p className="mt-6 text-center text-xs text-ink-400">
            New to CreatorBridge?{" "}
            <Link href="/register" className="font-semibold text-forest-800 hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
