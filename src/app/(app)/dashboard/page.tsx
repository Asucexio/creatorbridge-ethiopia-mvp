import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  CalendarClock,
  CircleDollarSign,
  ClipboardCheck,
  Compass,
  Megaphone,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getCreatorAnalytics, getOrgAnalytics } from "@/lib/analytics";
import { formatDate, formatETB, formatNumber, formatPercent } from "@/lib/money";
import {
  BOOKING_STATUS,
  CAMPAIGN_STATUS,
  DELIVERABLE_STATUS,
  VERIFICATION_STATUS,
  labelOf,
} from "@/lib/status";
import { Avatar, Badge, Card, EmptyState, InfoNote, PageHeader, StatCard } from "@/components/ui";
import { RevenueTrendChart } from "@/components/charts";
import { submitVerification } from "@/actions/creators";

export const metadata = { title: "Dashboard" };

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export default async function DashboardPage() {
  const user = await requireUser();

  if (user.role === "CREATOR" && user.creator) {
    return <CreatorDashboard userId={user.id} creatorId={user.creator.id} name={user.name} />;
  }
  if (user.role === "ADMIN") {
    return <AdminDashboard name={user.name} />;
  }
  if (user.role === "BRAND" && user.organizationId) {
    return <BrandDashboard orgId={user.organizationId} orgName={user.organization?.name ?? "your team"} name={user.name} />;
  }

  return (
    <div>
      <PageHeader title={`Welcome, ${user.name}`} description="Your workspace is being set up." />
      <EmptyState title="No workspace yet" description="Contact the platform team to connect your account to an organization." />
    </div>
  );
}

async function BrandDashboard({ orgId, orgName, name }: { orgId: string; orgName: string; name: string }) {
  const [analytics, activeCampaigns, bookings, pendingDeliverables, openBookings] = await Promise.all([
    getOrgAnalytics(orgId),
    db.campaign.count({ where: { orgId, status: "ACTIVE" } }),
    db.campaign.findMany({
      where: { orgId },
      include: { _count: { select: { bookings: true } } },
      orderBy: { startDate: "desc" },
      take: 4,
    }),
    db.deliverable.findMany({
      where: { status: "SUBMITTED", booking: { campaign: { orgId } } },
      include: { booking: { include: { creator: { include: { user: true } }, campaign: true } } },
      orderBy: { dueDate: "asc" },
      take: 4,
    }),
    db.booking.findMany({
      where: { campaign: { orgId }, status: { in: ["ACCEPTED", "COUNTERED", "PENDING"] } },
      include: { creator: { include: { user: true } }, campaign: true },
      orderBy: { deadline: "asc" },
      take: 4,
    }),
  ]);

  const topCreators = analytics.creators.slice(0, 4);
  const firstName = name.split(" ")[0];

  return (
    <div>
      <PageHeader
        eyebrow={`${greeting()}, ${firstName}`}
        title="Campaign command centre"
        description={`Here is how ${orgName} is performing across creator campaigns. Attribution follows rule v1.0 — attributed sales, not proven causation.`}
        actions={
          <>
            <Link href="/creators" className="btn-outline">
              <Compass className="h-4 w-4" /> Discover creators
            </Link>
            <Link href="/campaigns/new" className="btn-primary">
              <Megaphone className="h-4 w-4" /> New campaign
            </Link>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Attributed revenue"
          value={formatETB(analytics.totals.attributedRevenueCents)}
          sub={`${formatNumber(analytics.totals.attributedOrders)} attributed orders · all time`}
          icon={<CircleDollarSign className="h-4 w-4" />}
          tone="green"
        />
        <StatCard
          label="Return on ad spend"
          value={analytics.totals.roas !== null ? `${analytics.totals.roas.toFixed(2)}×` : "—"}
          sub={`Campaign cost ${formatETB(analytics.totals.campaignCostCents)}`}
          icon={<TrendingUp className="h-4 w-4" />}
          tone="amber"
        />
        <StatCard
          label="Active campaigns"
          value={activeCampaigns}
          sub={`${openBookings.length} collaborations needing attention`}
          icon={<Megaphone className="h-4 w-4" />}
          tone="blue"
        />
        <StatCard
          label="Tracked clicks"
          value={formatNumber(analytics.totals.clicks)}
          sub={`${formatPercent(analytics.totals.conversionRate)} click-to-order conversion`}
          icon={<ArrowUpRight className="h-4 w-4" />}
          tone="purple"
        />
      </div>

      <div className="mt-6 grid gap-5 xl:grid-cols-[1.55fr_1fr]">
        <Card className="p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-400">Attributed revenue</p>
              <p className="mt-0.5 font-display text-xl text-forest-900">Last six months</p>
            </div>
            <Link href="/analytics" className="btn-ghost btn-sm">
              Full analytics <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="mt-4">
            <RevenueTrendChart data={analytics.monthly} />
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-stone-100 pt-3 text-[11px] text-ink-400">
            <span>Cost per attributed order: <strong className="text-ink-800">{formatETB(analytics.totals.cpaoCents ?? 0)}</strong></span>
            <span>Conversion: <strong className="text-ink-800">{formatPercent(analytics.totals.conversionRate)}</strong></span>
            <span className="ml-auto inline-flex items-center gap-1 text-amber-700">
              <ShieldCheck className="h-3.5 w-3.5" /> Rule v1.0
            </span>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <p className="font-display text-xl text-forest-900">Needs your attention</p>
            <Badge tone={pendingDeliverables.length > 0 ? "amber" : "green"}>
              {pendingDeliverables.length + openBookings.length} items
            </Badge>
          </div>

          <div className="mt-4 space-y-3">
            {pendingDeliverables.map((item) => (
              <Link
                key={item.id}
                href={`/bookings/${item.bookingId}`}
                className="flex items-start gap-3 rounded-xl border border-stone-100 p-3 transition hover:border-forest-200 hover:bg-forest-50/30"
              >
                <Avatar name={item.booking.creator.user.name} tone={item.booking.creator.avatarTone} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-ink-800">{item.title}</p>
                  <p className="truncate text-[11px] text-ink-400">
                    {item.booking.creator.user.name} · {item.booking.campaign.name}
                  </p>
                </div>
                <Badge tone="blue">In review</Badge>
              </Link>
            ))}

            {openBookings
              .filter((b) => !pendingDeliverables.some((d) => d.bookingId === b.id))
              .slice(0, 3)
              .map((booking) => {
                const status = labelOf(BOOKING_STATUS, booking.status);
                return (
                  <Link
                    key={booking.id}
                    href={`/bookings/${booking.id}`}
                    className="flex items-start gap-3 rounded-xl border border-stone-100 p-3 transition hover:border-forest-200 hover:bg-forest-50/30"
                  >
                    <Avatar name={booking.creator.user.name} tone={booking.creator.avatarTone} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-ink-800">{booking.campaign.name}</p>
                      <p className="truncate text-[11px] text-ink-400">
                        {booking.creator.user.name} · due {formatDate(booking.deadline)}
                      </p>
                    </div>
                    <Badge tone={status.tone}>{status.label}</Badge>
                  </Link>
                );
              })}

            {pendingDeliverables.length === 0 && openBookings.length === 0 ? (
              <EmptyState title="All clear" description="No deliverables or bookings need action right now." />
            ) : null}
          </div>
        </Card>
      </div>

      <div className="mt-6 grid gap-5 xl:grid-cols-[1.55fr_1fr]">
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4">
            <p className="font-display text-xl text-forest-900">Campaigns</p>
            <Link href="/campaigns" className="text-xs font-semibold text-forest-700 hover:underline">
              View all
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] border-collapse">
              <thead className="table-head">
                <tr>
                  <th className="px-5 py-2.5">Campaign</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5">Bookings</th>
                  <th className="px-4 py-2.5">Budget</th>
                  <th className="px-4 py-2.5">Dates</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map((campaign) => {
                  const status = labelOf(CAMPAIGN_STATUS, campaign.status);
                  return (
                    <tr key={campaign.id} className="transition hover:bg-cream-50/70">
                      <td className="table-cell">
                        <Link href={`/campaigns/${campaign.id}`} className="font-semibold text-ink-800 hover:text-forest-700">
                          {campaign.name}
                        </Link>
                        <p className="mt-0.5 max-w-[260px] truncate text-[11px] text-ink-400">{campaign.goal}</p>
                      </td>
                      <td className="table-cell"><Badge tone={status.tone}>{status.label}</Badge></td>
                      <td className="table-cell text-ink-600">{campaign._count.bookings}</td>
                      <td className="table-cell font-medium text-ink-800">{formatETB(campaign.budgetCents, { compact: true })}</td>
                      <td className="table-cell text-[11px] text-ink-400">{formatDate(campaign.startDate)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <p className="font-display text-xl text-forest-900">Top creators</p>
            <Badge tone="amber">By attributed revenue</Badge>
          </div>
          <div className="mt-4 space-y-3">
            {topCreators.length === 0 ? (
              <EmptyState title="No attributed creators yet" description="Import orders to see which creators drive revenue." />
            ) : (
              topCreators.map((creator, index) => (
                <Link
                  key={creator.id}
                  href={`/creators/${creator.id}`}
                  className="flex items-center gap-3 rounded-xl border border-stone-100 p-2.5 transition hover:border-forest-200 hover:bg-forest-50/30"
                >
                  <span className="w-4 text-center font-display text-sm text-ink-300">{index + 1}</span>
                  <Avatar name={creator.name} tone={creator.avatarTone} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-ink-800">{creator.name}</p>
                    <p className="truncate text-[11px] text-ink-400">{creator.niche} · {creator.orders} orders</p>
                  </div>
                  <p className="text-xs font-semibold text-forest-800">{formatETB(creator.revenueCents, { compact: true })}</p>
                </Link>
              ))
            )}
          </div>
          <InfoNote>
            Attribution results show sales matched by coupon or tracked click under rule v1.0. They do not by themselves
            prove that a campaign caused additional sales.
          </InfoNote>
        </Card>
      </div>
    </div>
  );
}

async function CreatorDashboard({ userId, creatorId, name }: { userId: string; creatorId: string; name: string }) {
  const [analytics, profile, bookings, deliverables] = await Promise.all([
    getCreatorAnalytics(creatorId),
    db.creatorProfile.findUnique({ where: { id: creatorId }, include: { rateCards: true } }),
    db.booking.findMany({
      where: { creatorId },
      include: { campaign: { include: { organization: true } }, deliverables: true },
      orderBy: { updatedAt: "desc" },
      take: 5,
    }),
    db.deliverable.findMany({
      where: { booking: { creatorId }, status: { in: ["PENDING", "REVISION", "SUBMITTED"] } },
      include: { booking: { include: { campaign: true } } },
      orderBy: { dueDate: "asc" },
      take: 5,
    }),
  ]);

  if (!profile) {
    return <EmptyState title="Profile missing" description="Your creator profile was not found." />;
  }

  const verification = labelOf(VERIFICATION_STATUS, profile.verificationStatus);
  const firstName = name.split(" ")[0];

  return (
    <div>
      <PageHeader
        eyebrow={`${greeting()}, ${firstName}`}
        title="Your creator studio"
        description="Track bookings, submit work, follow payment status and see how your campaigns are attributed."
        actions={
          <>
            <Link href={`/creators/${creatorId}`} className="btn-outline">
              <Users className="h-4 w-4" /> View public profile
            </Link>
            <Link href="/bookings" className="btn-primary">
              <CalendarClock className="h-4 w-4" /> My bookings
            </Link>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Active bookings"
          value={analytics.activeBookings}
          sub={`${analytics.completedBookings} completed collaborations`}
          icon={<CalendarClock className="h-4 w-4" />}
          tone="blue"
        />
        <StatCard
          label="Confirmed earnings"
          value={formatETB(analytics.earningsConfirmedCents)}
          sub={`${formatETB(analytics.earningsPendingCents)} pending confirmation`}
          icon={<CircleDollarSign className="h-4 w-4" />}
          tone="green"
        />
        <StatCard
          label="Attributed sales"
          value={formatETB(analytics.attributedRevenueCents)}
          sub={`${formatNumber(analytics.attributedOrders)} orders matched to your campaigns`}
          icon={<TrendingUp className="h-4 w-4" />}
          tone="amber"
        />
        <StatCard
          label="Rating"
          value={analytics.rating > 0 ? `${analytics.rating.toFixed(1)} / 5` : "New"}
          sub={`${analytics.ratingCount} brand reviews`}
          icon={<BadgeCheck className="h-4 w-4" />}
          tone="purple"
        />
      </div>

      <div className="mt-6 grid gap-5 xl:grid-cols-[1.55fr_1fr]">
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4">
            <p className="font-display text-xl text-forest-900">Recent bookings</p>
            <Link href="/bookings" className="text-xs font-semibold text-forest-700 hover:underline">View all</Link>
          </div>
          <div className="divide-y divide-stone-100">
            {bookings.length === 0 ? (
              <div className="p-5">
                <EmptyState title="No bookings yet" description="Complete your profile and get verified to attract brands." />
              </div>
            ) : (
              bookings.map((booking) => {
                const status = labelOf(BOOKING_STATUS, booking.status);
                return (
                  <Link
                    key={booking.id}
                    href={`/bookings/${booking.id}`}
                    className="flex items-center gap-3 px-5 py-3.5 transition hover:bg-cream-50/70"
                  >
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-forest-50 text-forest-700">
                      <Megaphone className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink-800">{booking.campaign.name}</p>
                      <p className="truncate text-[11px] text-ink-400">
                        {booking.campaign.organization.name} · {formatETB(booking.rateCents)}
                      </p>
                    </div>
                    <Badge tone={status.tone}>{status.label}</Badge>
                    <ArrowRight className="h-4 w-4 shrink-0 text-ink-300" />
                  </Link>
                );
              })
            )}
          </div>
        </Card>

        <div className="space-y-5">
          <Card className="p-5">
            <div className="flex items-center justify-between">
              <p className="font-display text-xl text-forest-900">Verification</p>
              <Badge tone={verification.tone}>{verification.label}</Badge>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-ink-500">
              {profile.verified
                ? "Your verified badge is live on your public profile, which helps brands trust your audience data."
                : "Verified creators appear higher in discovery and convert more booking requests."}
            </p>
            {!profile.verified ? (
              <form action={submitVerification} className="mt-3">
                <button type="submit" className="btn-outline btn-sm w-full" disabled={profile.verificationStatus === "PENDING"}>
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {profile.verificationStatus === "PENDING" ? "Verification under review" : "Submit for verification"}
                </button>
              </form>
            ) : (
              <Link href={`/creators/${creatorId}`} className="btn-outline btn-sm mt-3 w-full">
                <BadgeCheck className="h-3.5 w-3.5" /> See verified profile
              </Link>
            )}
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between">
              <p className="font-display text-xl text-forest-900">Next deadlines</p>
              <CalendarClock className="h-4 w-4 text-ink-300" />
            </div>
            <div className="mt-4 space-y-3">
              {deliverables.length === 0 ? (
                <p className="text-xs text-ink-400">Nothing due. New bookings will appear here.</p>
              ) : (
                deliverables.map((item) => {
                  const status = labelOf(DELIVERABLE_STATUS, item.status);
                  return (
                    <Link
                      key={item.id}
                      href={`/bookings/${item.bookingId}`}
                      className="flex items-start gap-2.5 rounded-xl border border-stone-100 p-3 transition hover:border-forest-200"
                    >
                      <ClipboardCheck className="mt-0.5 h-4 w-4 shrink-0 text-forest-600" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-ink-800">{item.title}</p>
                        <p className="truncate text-[11px] text-ink-400">{formatDate(item.dueDate)} · {item.booking.campaign.name}</p>
                      </div>
                      <Badge tone={status.tone}>{status.label}</Badge>
                    </Link>
                  );
                })
              )}
            </div>
          </Card>
        </div>
      </div>

      <Card className="mt-5 p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-display text-xl text-forest-900">Your rate card is your shopfront</p>
            <p className="mt-1 max-w-xl text-xs leading-relaxed text-ink-400">
              Brands compare published services, prices in ETB and delivery times. Seed profiles include three services —
              update yours from the profile page.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {profile.rateCards?.slice(0, 3).map((rate) => (
              <span key={rate.id} className="rounded-lg border border-stone-200 bg-cream-50 px-3 py-2 text-[11px] text-ink-600">
                {rate.service} · <strong className="text-forest-800">{formatETB(rate.priceCents)}</strong>
              </span>
            ))}
          </div>
        </div>
      </Card>
    </div>
  );
}

async function AdminDashboard({ name }: { name: string }) {
  const [pendingVerification, creators, brands, orgs, campaigns, attributedRevenue, recentAudit, pendingProfiles] =
    await Promise.all([
      db.creatorProfile.count({ where: { verificationStatus: "PENDING" } }),
      db.creatorProfile.count(),
      db.user.count({ where: { role: "BRAND" } }),
      db.organization.count(),
      db.campaign.count(),
      db.attribution.aggregate({ _sum: { attributedRevenueCents: true }, _count: true }),
      db.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 6 }),
      db.creatorProfile.findMany({
        where: { verificationStatus: "PENDING" },
        include: { user: true },
        orderBy: { verificationSubmittedAt: "asc" },
        take: 4,
      }),
    ]);

  return (
    <div>
      <PageHeader
        eyebrow={`${greeting()}, ${name.split(" ")[0]}`}
        title="Platform overview"
        description="Trust operations, verification and activity across CreatorBridge Ethiopia."
        actions={
          <Link href="/admin/verification" className="btn-primary">
            <ShieldCheck className="h-4 w-4" /> Verification queue
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Pending verifications" value={pendingVerification} sub={`${creators} creator profiles total`} icon={<ShieldCheck className="h-4 w-4" />} tone="amber" />
        <StatCard label="Organizations" value={orgs} sub={`${brands} brand users`} icon={<Users className="h-4 w-4" />} tone="blue" />
        <StatCard label="Campaigns" value={campaigns} sub="Across all organizations" icon={<Megaphone className="h-4 w-4" />} tone="green" />
        <StatCard
          label="Attributed revenue"
          value={formatETB(attributedRevenue._sum.attributedRevenueCents ?? 0, { compact: true })}
          sub={`${formatNumber(attributedRevenue._count)} attributed orders`}
          icon={<TrendingUp className="h-4 w-4" />}
          tone="purple"
        />
      </div>

      <div className="mt-6 grid gap-5 xl:grid-cols-2">
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4">
            <div>
              <p className="font-display text-xl text-forest-900">Verification queue</p>
              <p className="text-xs text-ink-400">Oldest submissions first</p>
            </div>
            <Link href="/admin/verification" className="text-xs font-semibold text-forest-700 hover:underline">Open queue</Link>
          </div>
          <div className="divide-y divide-stone-100">
            {pendingProfiles.length === 0 ? (
              <div className="p-5">
                <EmptyState title="Queue is clear" description="No verification requests are waiting." />
              </div>
            ) : (
              pendingProfiles.map((profile) => (
                <div key={profile.id} className="flex items-center gap-3 px-5 py-3.5">
                  <Avatar name={profile.user.name} tone={profile.avatarTone} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink-800">{profile.user.name}</p>
                    <p className="truncate text-[11px] text-ink-400">
                      {profile.niche} · {formatNumber(profile.followers)} followers
                    </p>
                  </div>
                  <Badge tone="amber">Pending</Badge>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card className="overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4">
            <p className="font-display text-xl text-forest-900">Recent audit activity</p>
            <Link href="/admin/audit" className="text-xs font-semibold text-forest-700 hover:underline">Full log</Link>
          </div>
          <div className="divide-y divide-stone-100">
            {recentAudit.map((log) => (
              <div key={log.id} className="flex items-start gap-3 px-5 py-3">
                <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-ink-700">
                    <strong className="font-semibold text-ink-900">{log.actorName}</strong> · {log.action.replaceAll("_", " ").toLowerCase()}
                  </p>
                  {log.detail ? <p className="mt-0.5 truncate text-[11px] text-ink-400">{log.detail}</p> : null}
                </div>
                <span className="shrink-0 text-[10px] text-ink-400">{formatDate(log.createdAt)}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="mt-5">
        <InfoNote>
          This MVP keeps payment processing manual. Telebirr and CBE integrations, escrow and subscriptions sit in later
          phases of the project plan and are intentionally outside this build.
        </InfoNote>
      </div>
    </div>
  );
}
