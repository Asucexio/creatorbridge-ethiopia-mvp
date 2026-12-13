import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  BadgeCheck,
  CalendarClock,
  CheckCircle2,
  Globe2,
  Link2,
  MapPin,
  Pencil,
  ShieldCheck,
  Sparkles,
  Star,
  TrendingUp,
  Users,
} from "lucide-react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatETB, formatNumber } from "@/lib/money";
import { followerLabel, languagesOf, platformsOf, startingRate } from "@/lib/creators";
import { VERIFICATION_STATUS, labelOf } from "@/lib/status";
import { Avatar, Badge, Card, InfoNote } from "@/components/ui";
import { createBooking } from "@/actions/bookings";
import { submitVerification, toggleShortlist } from "@/actions/creators";

export default async function CreatorProfilePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; saved?: string }>;
}) {
  const { id } = await params;
  const { error, saved } = await searchParams;
  const user = await requireUser();

  const profile = await db.creatorProfile.findUnique({
    where: { id },
    include: {
      user: true,
      rateCards: { orderBy: { priceCents: "asc" } },
      portfolio: true,
      bookings: { select: { status: true, rateCents: true } },
    },
  });
  if (!profile) notFound();

  const isOwner = user.role === "CREATOR" && profile.userId === user.id;
  const isBrand = user.role === "BRAND";
  const verification = labelOf(VERIFICATION_STATUS, profile.verificationStatus);
  const platforms = platformsOf(profile.platforms);
  const languages = languagesOf(profile.languages);
  const rate = startingRate(profile.rateCards);
  const completed = profile.bookings.filter((b) => b.status === "COMPLETED").length;

  const campaigns = isBrand
    ? await db.campaign.findMany({
        where: { orgId: user.organizationId!, status: "ACTIVE" },
        orderBy: { startDate: "desc" },
      })
    : [];

  const shortlisted =
    isBrand && user.organizationId
      ? Boolean(
          await db.shortlist.findUnique({
            where: { orgId_creatorId: { orgId: user.organizationId, creatorId: profile.id } },
          }),
        )
      : false;

  const attributed =
    isBrand || user.role === "ADMIN"
      ? await db.attribution.aggregate({
          where: { booking: { creatorId: profile.id } },
          _sum: { attributedRevenueCents: true },
          _count: { _all: true },
        })
      : null;

  const deadlineDefault = new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10);

  return (
    <div>
      <Link href="/creators" className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-ink-400 hover:text-forest-800">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to discovery
      </Link>

      {error ? (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>
      ) : null}
      {saved ? (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          Profile updated.
        </div>
      ) : null}

      <Card className="overflow-hidden">
        <div className="relative h-28 bg-gradient-to-r from-forest-900 via-forest-700 to-forest-600 sm:h-32">
          <div className="absolute inset-0 opacity-20 [background-image:radial-gradient(circle_at_20%_20%,#E9B45B_0,transparent_35%),radial-gradient(circle_at_80%_30%,#7BA592_0,transparent_40%)]" />
        </div>
        <div className="px-5 pb-5 sm:px-7">
          <div className="-mt-10 flex flex-col gap-4 sm:-mt-12 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-end gap-4">
              <Avatar name={profile.user.name} tone={profile.avatarTone} size="xl" ring />
              <div className="pb-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <h1 className="font-display text-3xl tracking-tight text-forest-900">{profile.user.name}</h1>
                  {profile.verified ? <BadgeCheck className="h-5 w-5 text-emerald-600" /> : null}
                </div>
                <p className="mt-0.5 text-sm font-medium text-amber-700">{profile.niche}</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 pb-1">
              {isBrand ? (
                <>
                  <form action={toggleShortlist}>
                    <input type="hidden" name="creatorId" value={profile.id} />
                    <button type="submit" className="btn-outline btn-sm">
                      <Star className={`h-3.5 w-3.5 ${shortlisted ? "fill-amber-400 text-amber-500" : ""}`} />
                      {shortlisted ? "Shortlisted" : "Shortlist"}
                    </button>
                  </form>
                  <a href="#book" className="btn-primary btn-sm">
                    <CalendarClock className="h-3.5 w-3.5" /> Book collaboration
                  </a>
                </>
              ) : null}
              {isOwner ? (
                <Link href="/profile/edit" className="btn-outline btn-sm">
                  <Pencil className="h-3.5 w-3.5" /> Edit profile
                </Link>
              ) : null}
            </div>
          </div>

          <p className="mt-4 max-w-3xl text-sm leading-relaxed text-ink-600">{profile.headline}</p>

          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-ink-500">
            <span className="inline-flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-ink-300" /> {profile.location}</span>
            <span className="inline-flex items-center gap-1.5"><Globe2 className="h-3.5 w-3.5 text-ink-300" /> {languages.join(" · ")}</span>
            <span className="inline-flex items-center gap-1.5"><Users className="h-3.5 w-3.5 text-ink-300" /> {followerLabel(profile.followers)} combined audience</span>
            <span className="inline-flex items-center gap-1.5"><Sparkles className="h-3.5 w-3.5 text-ink-300" /> {profile.engagement.toFixed(1)}% engagement</span>
            <span className="inline-flex items-center gap-1.5">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> {profile.ratingAvg.toFixed(1)} ({profile.ratingCount} reviews)
            </span>
          </div>

          <div className="mt-4 flex flex-wrap gap-1.5">
            {platforms.map((platform) => (
              <span key={platform} className="rounded-md bg-cream-100 px-2.5 py-1 text-[11px] font-medium text-ink-600">{platform}</span>
            ))}
            <Badge tone={verification.tone}>{verification.label}</Badge>
          </div>
        </div>
      </Card>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.5fr_1fr]">
        <div className="space-y-5">
          <Card className="p-5">
            <h2 className="font-display text-xl text-forest-900">About</h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-ink-600">{profile.bio}</p>

            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: "Audience", value: followerLabel(profile.followers) },
                { label: "Engagement", value: `${profile.engagement.toFixed(1)}%` },
                { label: "Completed", value: String(completed) },
                { label: "Rating", value: profile.ratingAvg.toFixed(1) },
              ].map((stat) => (
                <div key={stat.label} className="rounded-xl bg-cream-50 px-3 py-3 ring-1 ring-stone-100">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-400">{stat.label}</p>
                  <p className="mt-1 font-display text-xl text-forest-900">{stat.value}</p>
                </div>
              ))}
            </div>
          </Card>

          <Card className="overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4">
              <div>
                <h2 className="font-display text-xl text-forest-900">Rate card</h2>
                <p className="text-xs text-ink-400">Published prices in ETB. Agree final scope in the booking.</p>
              </div>
              <Badge tone="amber">ETB</Badge>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[480px]">
                <thead className="table-head">
                  <tr>
                    <th className="px-5 py-2.5">Service</th>
                    <th className="px-4 py-2.5">Delivery</th>
                    <th className="px-5 py-2.5 text-right">Price</th>
                  </tr>
                </thead>
                <tbody>
                  {profile.rateCards.map((rateCard) => (
                    <tr key={rateCard.id}>
                      <td className="table-cell">
                        <p className="font-semibold text-ink-800">{rateCard.service}</p>
                        {rateCard.description ? <p className="mt-0.5 text-[11px] text-ink-400">{rateCard.description}</p> : null}
                      </td>
                      <td className="table-cell text-ink-500">{rateCard.deliveryDays} days</td>
                      <td className="table-cell text-right font-semibold text-forest-800">{formatETB(rateCard.priceCents)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {profile.portfolio.length > 0 ? (
            <Card className="p-5">
              <h2 className="font-display text-xl text-forest-900">Portfolio</h2>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {profile.portfolio.map((item) => (
                  <a
                    key={item.id}
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-3 rounded-xl border border-stone-100 p-3 transition hover:border-forest-200 hover:bg-forest-50/30"
                  >
                    <span className="grid h-9 w-9 place-items-center rounded-lg bg-forest-50 text-forest-700">
                      <Link2 className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-ink-800">{item.title}</p>
                      <p className="truncate text-[11px] text-ink-400">{item.url.replace(/^https?:\/\//, "")}</p>
                    </div>
                  </a>
                ))}
              </div>
            </Card>
          ) : null}

          {attributed ? (
            <Card className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display text-xl text-forest-900">Attributed performance</h2>
                  <p className="text-xs text-ink-400">Sales matched to this creator under attribution rule v1.0.</p>
                </div>
                <TrendingUp className="h-5 w-5 text-amber-500" />
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-stone-100 p-4">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-400">Attributed revenue</p>
                  <p className="mt-1 font-display text-2xl text-forest-900">
                    {formatETB(attributed._sum?.attributedRevenueCents ?? 0, { compact: true })}
                  </p>
                </div>
                <div className="rounded-xl border border-stone-100 p-4">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-400">Attributed orders</p>
                  <p className="mt-1 font-display text-2xl text-forest-900">{formatNumber(attributed._count?._all ?? 0)}</p>
                </div>
              </div>
              <p className="mt-3 text-[10px] leading-relaxed text-ink-400">
                Attributed sales, not proof of causation. Results depend on the brand's own order data and the documented
                matching rules.
              </p>
            </Card>
          ) : null}
        </div>

        <div className="space-y-4">
          {isBrand ? (
            <Card className="p-5" id="book">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl text-forest-900">Send a booking</h2>
                <Badge tone="green">ETB</Badge>
              </div>
              <p className="mt-1 text-xs text-ink-400">
                The creator can accept, decline or counter. Tracking assets are created automatically on acceptance.
              </p>

              {campaigns.length === 0 ? (
                <div className="mt-4">
                  <InfoNote>
                    You need an active campaign first.{" "}
                    <Link href="/campaigns/new" className="font-semibold underline">Create a campaign</Link>.
                  </InfoNote>
                </div>
              ) : (
                <form action={createBooking} className="mt-4 space-y-3">
                  <input type="hidden" name="creatorId" value={profile.id} />
                  <div>
                    <label htmlFor="campaignId" className="label">Campaign</label>
                    <select id="campaignId" name="campaignId" required className="input">
                      {campaigns.map((campaign) => (
                        <option key={campaign.id} value={campaign.id}>{campaign.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="rate" className="label">Rate (ETB)</label>
                      <input
                        id="rate"
                        name="rate"
                        inputMode="numeric"
                        defaultValue={rate !== null ? String(rate / 100) : ""}
                        required
                        className="input"
                      />
                    </div>
                    <div>
                      <label htmlFor="deadline" className="label">Deadline</label>
                      <input id="deadline" name="deadline" type="date" defaultValue={deadlineDefault} required className="input" />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="scope" className="label">Scope</label>
                    <input
                      id="scope"
                      name="scope"
                      defaultValue={profile.rateCards[0]?.service ?? "Collaboration deliverable"}
                      required
                      className="input"
                      placeholder="1 Instagram Reel + 3 stories"
                    />
                  </div>
                  <div>
                    <label htmlFor="terms" className="label">Terms</label>
                    <textarea
                      id="terms"
                      name="terms"
                      rows={3}
                      className="input resize-none"
                      defaultValue="50% deposit on acceptance, balance after approval. One revision round. 30-day organic usage."
                    />
                  </div>
                  <button type="submit" className="btn-primary w-full">
                    <CalendarClock className="h-4 w-4" /> Send booking request
                  </button>
                </form>
              )}
            </Card>
          ) : null}

          {isOwner ? (
            <Card className="p-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl text-forest-900">Verification</h2>
                <Badge tone={verification.tone}>{verification.label}</Badge>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-ink-500">
                {profile.verificationNote ?? "Submit identity and audience screenshots for review by the platform team."}
              </p>
              {!profile.verified && profile.verificationStatus !== "PENDING" ? (
                <form action={submitVerification} className="mt-3">
                  <button type="submit" className="btn-outline btn-sm w-full">
                    <ShieldCheck className="h-3.5 w-3.5" /> Submit for verification
                  </button>
                </form>
              ) : null}
              <div className="mt-4 space-y-2 border-t border-stone-100 pt-3 text-[11px] text-ink-500">
                <p className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Verified badge on public profile</p>
                <p className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Higher placement in discovery</p>
                <p className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Trust signal for brand bookings</p>
              </div>
            </Card>
          ) : null}

          <Card className="p-5">
            <h2 className="font-display text-xl text-forest-900">How booking works</h2>
            <ol className="mt-3 space-y-3 text-xs leading-relaxed text-ink-500">
              <li className="flex gap-2.5"><span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-forest-800 text-[10px] font-bold text-cream-50">1</span> Brand sends a booking with scope, rate and deadline.</li>
              <li className="flex gap-2.5"><span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-forest-800 text-[10px] font-bold text-cream-50">2</span> Creator accepts, declines or counters the offer.</li>
              <li className="flex gap-2.5"><span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-forest-800 text-[10px] font-bold text-cream-50">3</span> On acceptance, tracking link, coupon and QR code are generated.</li>
              <li className="flex gap-2.5"><span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-forest-800 text-[10px] font-bold text-cream-50">4</span> Deliverables and payment milestones are tracked in the booking.</li>
            </ol>
          </Card>
        </div>
      </div>
    </div>
  );
}
