import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CircleDollarSign,
  Compass,
  Link2,
  Megaphone,
  QrCode,
  Ticket,
  TrendingUp,
} from "lucide-react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatDate, formatETB, formatNumber, formatPercent } from "@/lib/money";
import { BOOKING_STATUS, CAMPAIGN_STATUS, DELIVERABLE_STATUS, labelOf } from "@/lib/status";
import { Avatar, Badge, Card, EmptyState, InfoNote, PageHeader, Progress, StatCard } from "@/components/ui";
import { updateCampaignStatus } from "@/actions/campaigns";

export const metadata = { title: "Campaign" };

export default async function CampaignDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();

  const campaign = await db.campaign.findUnique({
    where: { id },
    include: {
      organization: true,
      bookings: {
        include: {
          creator: { include: { user: true } },
          trackingLink: true,
          coupon: true,
          deliverables: true,
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });
  if (!campaign) notFound();
  if (user.role === "BRAND" && campaign.orgId !== user.organizationId) notFound();
  if (user.role === "CREATOR") notFound();

  const attributions = await db.attribution.findMany({
    where: { booking: { campaignId: campaign.id } },
    include: { order: true, booking: { include: { creator: { include: { user: true } } } } },
  });

  const cost = campaign.bookings
    .filter((booking) => ["ACCEPTED", "COMPLETED"].includes(booking.status))
    .reduce((sum, booking) => sum + booking.rateCents, 0);
  const revenue = attributions.reduce((sum, item) => sum + item.attributedRevenueCents, 0);
  const clicks = campaign.bookings.reduce((sum, booking) => sum + (booking.trackingLink?.clicks ?? 0), 0);
  const roas = cost > 0 ? revenue / cost : null;
  const status = labelOf(CAMPAIGN_STATUS, campaign.status);
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  const approvedDeliverables = campaign.bookings.flatMap((b) => b.deliverables).filter((d) => d.status === "APPROVED").length;
  const allDeliverables = campaign.bookings.flatMap((b) => b.deliverables).length;

  return (
    <div>
      <Link href="/campaigns" className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-ink-400 hover:text-forest-800">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to campaigns
      </Link>

      <PageHeader
        eyebrow={campaign.organization.name}
        title={campaign.name}
        description={campaign.goal}
        actions={
          <>
            <Badge tone={status.tone}>{status.label}</Badge>
            {user.role === "BRAND" ? (
              <Link href="/creators" className="btn-primary">
                <Compass className="h-4 w-4" /> Invite creators
              </Link>
            ) : null}
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Budget" value={formatETB(campaign.budgetCents, { compact: true })} sub={`${formatDate(campaign.startDate)} – ${formatDate(campaign.endDate)}`} icon={<CircleDollarSign className="h-4 w-4" />} tone="amber" />
        <StatCard label="Committed spend" value={formatETB(cost, { compact: true })} sub={`${campaign.bookings.length} creator bookings`} icon={<Megaphone className="h-4 w-4" />} tone="blue" />
        <StatCard label="Attributed revenue" value={formatETB(revenue, { compact: true })} sub={`${formatNumber(attributions.length)} attributed orders`} icon={<TrendingUp className="h-4 w-4" />} tone="green" />
        <StatCard label="ROAS" value={roas !== null ? `${roas.toFixed(2)}×` : "—"} sub={`${formatNumber(clicks)} tracked clicks · ${formatPercent(clicks > 0 ? (attributions.length / clicks) * 100 : null)} conversion`} icon={<TrendingUp className="h-4 w-4" />} tone="purple" />
      </div>

      <div className="mt-6 grid gap-5 xl:grid-cols-[1.6fr_1fr]">
        <div className="space-y-5">
          <Card className="p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl text-forest-900">Brief</h2>
              <span className="inline-flex items-center gap-1.5 text-[11px] text-ink-400">
                <CalendarDays className="h-3.5 w-3.5" /> {formatDate(campaign.startDate)} – {formatDate(campaign.endDate)}
              </span>
            </div>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-ink-600">{campaign.brief}</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl bg-cream-50 p-3 ring-1 ring-stone-100">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-400">Budget used</p>
                <div className="mt-1.5"><Progress value={campaign.budgetCents > 0 ? (cost / campaign.budgetCents) * 100 : 0} /></div>
                <p className="mt-1.5 text-[11px] text-ink-500">{formatPercent(campaign.budgetCents > 0 ? (cost / campaign.budgetCents) * 100 : 0)} committed</p>
              </div>
              <div className="rounded-xl bg-cream-50 p-3 ring-1 ring-stone-100">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-400">Deliverables</p>
                <p className="mt-1 font-display text-xl text-forest-900">{approvedDeliverables}/{allDeliverables}</p>
                <p className="text-[11px] text-ink-500">approved</p>
              </div>
              <div className="rounded-xl bg-cream-50 p-3 ring-1 ring-stone-100">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-400">Creators</p>
                <p className="mt-1 font-display text-xl text-forest-900">{campaign.bookings.length}</p>
                <p className="text-[11px] text-ink-500">booked</p>
              </div>
            </div>
          </Card>

          <Card className="overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4">
              <p className="font-display text-xl text-forest-900">Creator bookings</p>
              <span className="text-[11px] text-ink-400">{campaign.bookings.length} total</span>
            </div>
            {campaign.bookings.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  icon={<Compass className="h-5 w-5" />}
                  title="No creators booked yet"
                  description="Browse discovery and send a booking request to start this campaign."
                  action={user.role === "BRAND" ? <Link href="/creators" className="btn-primary btn-sm">Discover creators</Link> : undefined}
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px]">
                  <thead className="table-head">
                    <tr>
                      <th className="px-5 py-3">Creator</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Rate</th>
                      <th className="px-4 py-3">Deliverables</th>
                      <th className="px-4 py-3">Deadline</th>
                      <th className="px-5 py-3" />
                    </tr>
                  </thead>
                  <tbody>
                    {campaign.bookings.map((booking) => {
                      const bookingStatus = labelOf(BOOKING_STATUS, booking.status);
                      const approved = booking.deliverables.filter((d) => d.status === "APPROVED").length;
                      return (
                        <tr key={booking.id} className="transition hover:bg-cream-50/70">
                          <td className="table-cell">
                            <Link href={`/bookings/${booking.id}`} className="flex items-center gap-2.5">
                              <Avatar name={booking.creator.user.name} tone={booking.creator.avatarTone} size="sm" />
                              <div>
                                <p className="font-semibold text-ink-800">{booking.creator.user.name}</p>
                                <p className="text-[11px] text-ink-400">{booking.scope}</p>
                              </div>
                            </Link>
                          </td>
                          <td className="table-cell"><Badge tone={bookingStatus.tone}>{bookingStatus.label}</Badge></td>
                          <td className="table-cell font-medium text-ink-700">{formatETB(booking.rateCents)}</td>
                          <td className="table-cell text-ink-500">{approved}/{booking.deliverables.length} approved</td>
                          <td className="table-cell text-ink-500">{formatDate(booking.deadline)}</td>
                          <td className="table-cell text-right">
                            <Link href={`/bookings/${booking.id}`} className="btn-ghost btn-sm">Open <ArrowRight className="h-3.5 w-3.5" /></Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          <Card className="overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4">
              <div>
                <p className="font-display text-xl text-forest-900">Tracking assets</p>
                <p className="text-xs text-ink-400">Links, coupons and QR codes created on booking acceptance.</p>
              </div>
              <Link href="/attribution" className="text-xs font-semibold text-forest-700 hover:underline">Attribution</Link>
            </div>
            <div className="divide-y divide-stone-100">
              {campaign.bookings.filter((booking) => booking.trackingLink).length === 0 ? (
                <p className="px-5 py-5 text-xs text-ink-400">No tracking assets yet. They appear once a creator accepts.</p>
              ) : (
                campaign.bookings
                  .filter((booking) => booking.trackingLink)
                  .map((booking) => (
                    <div key={booking.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center">
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-ink-800">{booking.creator.user.name}</p>
                        <p className="mt-1 truncate font-mono text-[11px] text-ink-500">{baseUrl}/r/{booking.trackingLink!.code}</p>
                      </div>
                      {booking.coupon ? (
                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-100 px-2.5 py-1 font-mono text-[11px] font-semibold text-amber-800">
                          <Ticket className="h-3.5 w-3.5" /> {booking.coupon.code}
                        </span>
                      ) : null}
                      <span className="inline-flex items-center gap-1 text-[11px] text-ink-500">
                        <Link2 className="h-3.5 w-3.5" /> {formatNumber(booking.trackingLink!.clicks)} clicks
                      </span>
                      {booking.coupon ? (
                        <img
                          src={`/api/qr/${booking.trackingLink!.code}`}
                          alt={`QR code for ${booking.creator.user.name}`}
                          className="h-12 w-12 rounded border border-stone-200 bg-white p-0.5"
                        />
                      ) : (
                        <QrCode className="h-6 w-6 text-ink-300" />
                      )}
                    </div>
                  ))
              )}
            </div>
          </Card>
        </div>

        <div className="space-y-4">
          {user.role === "BRAND" ? (
            <Card className="p-5">
              <p className="font-display text-lg text-forest-900">Campaign status</p>
              <p className="mt-1 text-xs text-ink-400">Pause a campaign to stop new bookings; complete it when all work is approved.</p>
              <form action={updateCampaignStatus} className="mt-3 flex flex-wrap gap-2">
                <input type="hidden" name="campaignId" value={campaign.id} />
                {["ACTIVE", "PAUSED", "COMPLETED"].map((value) => (
                  <button
                    key={value}
                    type="submit"
                    name="status"
                    value={value}
                    disabled={campaign.status === value}
                    className={campaign.status === value ? "btn-outline btn-sm opacity-60" : "btn-outline btn-sm"}
                  >
                    {value === "ACTIVE" ? "Activate" : value === "PAUSED" ? "Pause" : "Complete"}
                  </button>
                ))}
              </form>
            </Card>
          ) : null}

          <Card className="p-5">
            <p className="font-display text-lg text-forest-900">Attribution snapshot</p>
            <div className="mt-3 space-y-3">
              {[
                { label: "Attributed orders", value: formatNumber(attributions.length) },
                { label: "Attributed revenue", value: formatETB(revenue) },
                { label: "Tracked clicks", value: formatNumber(clicks) },
                { label: "Cost per attributed order", value: attributions.length > 0 ? formatETB(Math.round(cost / attributions.length)) : "—" },
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between border-b border-stone-100 pb-2 last:border-0 last:pb-0">
                  <span className="text-xs text-ink-400">{row.label}</span>
                  <span className="text-xs font-semibold text-ink-800">{row.value}</span>
                </div>
              ))}
            </div>
            <InfoNote>
              Attributed sales under rule v1.0. This is not proof that the campaign caused additional sales.
            </InfoNote>
          </Card>

          <Card className="p-5">
            <p className="font-display text-lg text-forest-900">Recently attributed</p>
            <div className="mt-3 space-y-2">
              {attributions.slice(0, 5).map((item) => (
                <div key={item.id} className="flex items-center gap-2 text-[11px]">
                  <Badge tone={item.method === "COUPON" ? "amber" : "blue"}>{item.method.toLowerCase()}</Badge>
                  <span className="min-w-0 flex-1 truncate text-ink-600">{item.booking.creator.user.name}</span>
                  <span className="font-semibold text-forest-800">{formatETB(item.attributedRevenueCents, { compact: true })}</span>
                </div>
              ))}
              {attributions.length === 0 ? <p className="text-xs text-ink-400">No attributed orders yet.</p> : null}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
