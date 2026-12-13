import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, BadgeCheck, MapPin, ShieldCheck, Sparkles, Star, Ticket } from "lucide-react";
import { db } from "@/lib/db";
import { Avatar } from "@/components/ui";
import { CopyButton } from "@/components/copy-button";
import { followerLabel, platformsOf } from "@/lib/creators";
import { formatETB } from "@/lib/money";

export default async function TrackLandingPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const link = await db.trackingLink.findUnique({
    where: { code },
    include: {
      booking: {
        include: {
          campaign: { include: { organization: true } },
          creator: { include: { user: true } },
          coupon: true,
        },
      },
    },
  });
  if (!link) notFound();

  const { booking } = link;
  const { campaign, creator, coupon } = booking;
  const platforms = platformsOf(creator.platforms);

  return (
    <div className="min-h-screen bg-cream-100">
      <header className="border-b border-stone-200/70 bg-cream-50">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4">
          <Link href="/" className="font-display text-lg text-forest-900">
            Creator<span className="text-amber-600">Bridge</span>
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-forest-800 px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-cream-50">
            <ShieldCheck className="h-3 w-3 text-amber-400" /> Tracked campaign
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-5 py-8 sm:py-12">
        <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <div className="card overflow-hidden">
            <div className="relative h-40 bg-gradient-to-br from-forest-900 via-forest-700 to-forest-500 sm:h-52">
              <div className="absolute inset-0 opacity-25 [background-image:radial-gradient(circle_at_25%_25%,#E9B45B_0,transparent_40%),radial-gradient(circle_at_75%_60%,#FBEFD6_0,transparent_35%)]" />
              <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-amber-300">{campaign.organization.name}</p>
                  <h1 className="mt-1 font-display text-3xl leading-tight text-cream-50 sm:text-4xl">{campaign.name}</h1>
                </div>
                <span className="hidden rounded-full border border-cream-50/20 bg-cream-50/10 px-3 py-1 text-[10px] font-semibold text-cream-100 backdrop-blur sm:inline-flex">
                  {formatETB(booking.rateCents, { compact: true })} collaboration
                </span>
              </div>
            </div>

            <div className="p-5 sm:p-7">
              <p className="text-sm leading-relaxed text-ink-600">{campaign.brief}</p>

              {coupon ? (
                <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50/70 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-amber-700">Exclusive code</p>
                      <p className="mt-1 font-mono text-2xl font-bold tracking-wider text-amber-900">{coupon.code}</p>
                      <p className="mt-0.5 text-[11px] text-amber-700">Save {coupon.discountPct}% at checkout</p>
                    </div>
                    <CopyButton value={coupon.code} label="Copy code" />
                  </div>
                </div>
              ) : null}

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <a
                  href={campaign.organization.website ?? "https://example.com"}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-primary"
                >
                  Shop {campaign.organization.name} <ArrowRight className="h-4 w-4" />
                </a>
                <span className="text-[11px] text-ink-400">Demo landing page for the tracked campaign.</span>
              </div>

              <div className="mt-6 rounded-xl bg-cream-50 p-3 text-[10px] leading-relaxed text-ink-400 ring-1 ring-stone-100">
                This page is reached through a tracked referral link. Visits are recorded as clicks and may be used to
                attribute orders under CreatorBridge rule v1.0. No personal data beyond a click timestamp is stored in
                this demo.
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="card p-5">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-ink-400">Recommended by</p>
              <div className="mt-3 flex items-center gap-3">
                <Avatar name={creator.user.name} tone={creator.avatarTone} size="lg" ring />
                <div>
                  <Link href={`/creators/${creator.id}`} className="flex items-center gap-1.5 font-display text-xl text-forest-900 hover:underline">
                    {creator.user.name}
                    {creator.verified ? <BadgeCheck className="h-4 w-4 text-emerald-600" /> : null}
                  </Link>
                  <p className="text-xs text-ink-400">{creator.niche}</p>
                </div>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-ink-500">{creator.headline}</p>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-ink-500">
                <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3 text-ink-300" /> {creator.location}</span>
                <span className="inline-flex items-center gap-1"><Star className="h-3 w-3 fill-amber-400 text-amber-400" /> {creator.ratingAvg.toFixed(1)}</span>
                <span>{(creator.followers / 1000).toFixed(0)}k audience</span>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {platforms.map((platform) => (
                  <span key={platform} className="rounded bg-cream-100 px-2 py-0.5 text-[10px] text-ink-600">{platform}</span>
                ))}
              </div>
            </div>

            <div className="card p-5">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-amber-500" />
                <p className="font-display text-lg text-forest-900">Why this page exists</p>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-ink-500">
                Brands use CreatorBridge to see which creator campaigns lead to orders — not just likes. Every visit here
                is part of a documented attribution trail.
              </p>
              <Link href="/register" className="btn-outline btn-sm mt-3 w-full">
                Explore CreatorBridge <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="card p-5">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-ink-400">Campaign details</p>
              <dl className="mt-2 space-y-2 text-xs">
                <div className="flex items-center justify-between"><dt className="text-ink-400">Goal</dt><dd className="max-w-[60%] text-right text-ink-700">{campaign.goal}</dd></div>
                <div className="flex items-center justify-between"><dt className="text-ink-400">Rate</dt><dd className="font-semibold text-forest-800">{formatETB(booking.rateCents)}</dd></div>
                <div className="flex items-center justify-between"><dt className="text-ink-400">Deliverables</dt><dd className="text-ink-700">{booking.scope}</dd></div>
                <div className="flex items-center justify-between"><dt className="text-ink-400">Audience</dt><dd className="text-ink-700">{followerLabel(creator.followers)}</dd></div>
              </dl>
            </div>
          </div>
        </div>
      </main>

      <footer className="border-t border-stone-200/70 bg-cream-50 py-6">
        <div className="mx-auto flex max-w-5xl flex-col gap-2 px-5 text-[11px] text-ink-400 sm:flex-row sm:items-center sm:justify-between">
          <p>CreatorBridge Ethiopia · creator marketplace and attribution.</p>
          <p>Attributed sales are not proof of causation.</p>
        </div>
      </footer>
    </div>
  );
}
