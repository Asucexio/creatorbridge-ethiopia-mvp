import Link from "next/link";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import Logo from "@/components/logo";
import { registerAction } from "@/actions/auth";

export const metadata = { title: "Create an account" };

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <div className="grid min-h-screen lg:grid-cols-[0.95fr_1.05fr]">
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
          <h2 className="font-display text-3xl tracking-tight text-forest-900">Create your account</h2>
          <p className="mt-1.5 text-sm text-ink-400">Start as a brand or a creator. You can switch later with a new account.</p>

          {error ? (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>
          ) : null}

          <form action={registerAction} className="mt-6 space-y-4">
            <div className="grid gap-2 sm:grid-cols-2">
              <label className="cursor-pointer rounded-xl border border-stone-200 bg-white p-3.5 transition has-[:checked]:border-forest-600 has-[:checked]:bg-forest-50/50 has-[:checked]:ring-1 has-[:checked]:ring-forest-600">
                <input type="radio" name="role" value="BRAND" defaultChecked className="sr-only" />
                <span className="block text-xs font-bold text-forest-900">I'm a brand</span>
                <span className="mt-0.5 block text-[11px] leading-snug text-ink-400">Discover creators and run campaigns</span>
              </label>
              <label className="cursor-pointer rounded-xl border border-stone-200 bg-white p-3.5 transition has-[:checked]:border-forest-600 has-[:checked]:bg-forest-50/50 has-[:checked]:ring-1 has-[:checked]:ring-forest-600">
                <input type="radio" name="role" value="CREATOR" className="sr-only" />
                <span className="block text-xs font-bold text-forest-900">I'm a creator</span>
                <span className="mt-0.5 block text-[11px] leading-snug text-ink-400">Publish rates and receive bookings</span>
              </label>
            </div>

            <div>
              <label htmlFor="name" className="label">Full name</label>
              <input id="name" name="name" required className="input" placeholder="Selam Tesfaye" />
            </div>
            <div>
              <label htmlFor="email" className="label">Work email</label>
              <input id="email" name="email" type="email" required className="input" placeholder="you@company.et" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="password" className="label">Password</label>
                <input id="password" name="password" type="password" minLength={8} required className="input" placeholder="At least 8 characters" />
              </div>
              <div>
                <label htmlFor="orgName" className="label">Organization <span className="normal-case text-ink-300">(brands)</span></label>
                <input id="orgName" name="orgName" className="input" placeholder="EthioFresh Foods" />
              </div>
            </div>
            <div>
              <label htmlFor="niche" className="label">Niche <span className="normal-case text-ink-300">(creators)</span></label>
              <input id="niche" name="niche" className="input" placeholder="Food & Lifestyle" />
            </div>

            <button type="submit" className="btn-primary w-full">
              Create account <ArrowRight className="h-4 w-4" />
            </button>
            <p className="text-center text-[11px] leading-relaxed text-ink-400">
              By creating an account you agree to the platform terms. Payments are recorded manually in this MVP.
            </p>
          </form>

          <p className="mt-6 text-center text-xs text-ink-400">
            Already have an account?{" "}
            <Link href="/login" className="font-semibold text-forest-800 hover:underline">Sign in</Link>
          </p>
        </div>
      </div>

      <div className="relative hidden overflow-hidden bg-forest-900 px-10 py-10 lg:flex lg:flex-col lg:justify-center">
        <div className="absolute -right-20 top-10 h-80 w-80 rounded-full bg-amber-400/10 blur-3xl" />
        <div className="relative mx-auto max-w-md">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-amber-400">What you get</p>
          <h1 className="mt-3 font-display text-4xl leading-tight text-cream-50">
            One shared record of the work and the results.
          </h1>
          <div className="mt-8 space-y-5">
            {[
              { title: "Structured profiles and rate cards", body: "No more screenshots and guesswork. Clear scope, prices and delivery times in ETB." },
              { title: "A campaign workspace", body: "Bookings, messaging, deliverables and payment milestones stay together with the campaign." },
              { title: "Attribution you can inspect", body: "Rules, versions and every match are visible. Results are attributed sales, not proven causation." },
            ].map((item) => (
              <div key={item.title} className="flex gap-3">
                <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-amber-400/15 text-amber-400">
                  <Check className="h-3.5 w-3.5" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-cream-50">{item.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-cream-200/55">{item.body}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-9 rounded-2xl border border-cream-50/10 bg-cream-50/[0.04] p-5">
            <p className="text-xs leading-relaxed text-cream-200/70">
              “We could finally compare creators on the same terms and show which campaign produced orders — not just
              views.”
            </p>
            <p className="mt-3 text-[11px] font-semibold text-cream-50">Beta brand · Addis Ababa</p>
          </div>
        </div>
      </div>
    </div>
  );
}
