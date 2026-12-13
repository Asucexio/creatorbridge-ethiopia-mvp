import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Link2,
  MousePointerClick,
  Plus,
  RefreshCw,
  ShoppingBag,
  Ticket,
  TrendingUp,
} from "lucide-react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatDate, formatETB, formatNumber, formatPercent } from "@/lib/money";
import {
  ATTRIBUTION_RULE_VERSION,
  CLICK_WINDOW_DAYS,
} from "@/lib/attribution/engine";
import { ORDER_STATUS, labelOf } from "@/lib/status";
import { Avatar, Badge, Card, EmptyState, InfoNote, PageHeader, StatCard } from "@/components/ui";
import { CopyButton } from "@/components/copy-button";
import { retryUnattributed } from "@/actions/attribution";

export const metadata = { title: "Attribution" };

export default async function AttributionPage({
  searchParams,
}: {
  searchParams: Promise<{ replayed?: string }>;
}) {
  const user = await requireUser();
  const { replayed } = await searchParams;

  const bookingWhere =
    user.role === "CREATOR"
      ? { creator: { userId: user.id } }
      : user.role === "BRAND"
        ? { campaign: { orgId: user.organizationId! } }
        : {};

  const bookings = await db.booking.findMany({
    where: bookingWhere,
    include: {
      creator: { include: { user: true } },
      campaign: { include: { organization: true } },
      trackingLink: true,
      coupon: true,
    },
    orderBy: { createdAt: "desc" },
  });

  const attributions = await db.attribution.findMany({
    where:
      user.role === "CREATOR"
        ? { booking: { creator: { userId: user.id } } }
        : user.role === "BRAND"
          ? { booking: { campaign: { orgId: user.organizationId! } } }
          : {},
    include: {
      order: true,
      booking: { include: { creator: { include: { user: true } }, campaign: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const totalOrders =
    user.role === "CREATOR"
      ? null
      : await db.order.count({
          where: user.role === "BRAND" ? { orgId: user.organizationId! } : {},
        });

  const clicks = bookings.reduce((sum, booking) => sum + (booking.trackingLink?.clicks ?? 0), 0);
  const revenue = attributions.reduce((sum, item) => sum + item.attributedRevenueCents, 0);
  const conversion = clicks > 0 ? (attributions.length / clicks) * 100 : null;
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  const perBooking = new Map<string, { orders: number; revenue: number }>();
  for (const item of attributions) {
    const current = perBooking.get(item.bookingId) ?? { orders: 0, revenue: 0 };
    current.orders += 1;
    current.revenue += item.attributedRevenueCents;
    perBooking.set(item.bookingId, current);
  }

  const assets = bookings.filter((booking) => booking.trackingLink);
  const orgs = user.role === "ADMIN" ? await db.organization.findMany({ orderBy: { name: "asc" } }) : [];

  return (
    <div>
      <PageHeader
        eyebrow="Sales attribution"
        title={user.role === "CREATOR" ? "My tracking links" : "Attribution"}
        description="Connect creator campaigns to real orders using unique links, coupons and QR codes — with documented, versioned rules."
        actions={
          user.role === "BRAND" ? (
            <Link href="/attribution/import" className="btn-primary">
              <Plus className="h-4 w-4" /> Import orders
            </Link>
          ) : null
        }
      />

      {replayed ? (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          Re-ran the engine on unattributed orders: {replayed} new attribution{replayed === "1" ? "" : "s"} created.
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Attributed orders" value={formatNumber(attributions.length)} sub={totalOrders !== null ? `${formatNumber(totalOrders)} total imported orders` : "Matched to your campaigns"} icon={<ShoppingBag className="h-4 w-4" />} tone="green" />
        <StatCard label="Attributed revenue" value={formatETB(revenue, { compact: true })} sub="Net of refunds and cancellations" icon={<TrendingUp className="h-4 w-4" />} tone="amber" />
        <StatCard label="Tracked clicks" value={formatNumber(clicks)} sub={`${assets.length} active tracking links`} icon={<MousePointerClick className="h-4 w-4" />} tone="blue" />
        <StatCard label="Click conversion" value={formatPercent(conversion)} sub={`Rule ${ATTRIBUTION_RULE_VERSION}`} icon={<CheckCircle2 className="h-4 w-4" />} tone="purple" />
      </div>

      <div className="mt-5">
        <InfoNote>
          Attribution shows sales <strong className="font-semibold">matched under the platform rules</strong>, not proof
          that a campaign caused additional sales. Rule v1.0: coupon match first, otherwise the last tracked click within{" "}
          {CLICK_WINDOW_DAYS} days before the order. Cancelled orders are not attributed; refunds reduce net revenue.
        </InfoNote>
      </div>

      <Card className="mt-5 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4">
          <div>
            <p className="font-display text-xl text-forest-900">Tracking assets</p>
            <p className="text-xs text-ink-400">One link, coupon and QR code per accepted collaboration.</p>
          </div>
          {user.role === "BRAND" ? (
            <Link href="/attribution/import" className="text-xs font-semibold text-forest-700 hover:underline">Import orders</Link>
          ) : null}
        </div>

        {assets.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={<Link2 className="h-5 w-5" />}
              title="No tracking assets yet"
              description="Accept a booking to generate a referral link, coupon and QR code automatically."
              action={user.role === "BRAND" ? <Link href="/creators" className="btn-primary btn-sm">Book a creator</Link> : undefined}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px]">
              <thead className="table-head">
                <tr>
                  <th className="px-5 py-3">Creator</th>
                  <th className="px-4 py-3">Campaign</th>
                  <th className="px-4 py-3">Referral link</th>
                  <th className="px-4 py-3">Coupon</th>
                  <th className="px-4 py-3">Clicks</th>
                  <th className="px-4 py-3">Orders</th>
                  <th className="px-4 py-3">Revenue</th>
                  <th className="px-5 py-3">QR</th>
                </tr>
              </thead>
              <tbody>
                {assets.map((booking) => {
                  const stats = perBooking.get(booking.id) ?? { orders: 0, revenue: 0 };
                  return (
                    <tr key={booking.id} className="transition hover:bg-cream-50/70">
                      <td className="table-cell">
                        <Link href={`/bookings/${booking.id}`} className="flex items-center gap-2">
                          <Avatar name={booking.creator.user.name} tone={booking.creator.avatarTone} size="xs" />
                          <span className="text-xs font-semibold text-ink-800">{booking.creator.user.name}</span>
                        </Link>
                      </td>
                      <td className="table-cell text-xs text-ink-500">{booking.campaign.name}</td>
                      <td className="table-cell">
                        <div className="flex items-center gap-1.5">
                          <span className="max-w-[190px] truncate font-mono text-[10px] text-ink-500">/r/{booking.trackingLink!.code}</span>
                          <CopyButton value={`${baseUrl}/r/${booking.trackingLink!.code}`} label="Copy" />
                        </div>
                      </td>
                      <td className="table-cell">
                        {booking.coupon ? (
                          <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-1.5 py-1 font-mono text-[10px] font-semibold text-amber-800">
                            <Ticket className="h-3 w-3" /> {booking.coupon.code}
                          </span>
                        ) : "—"}
                      </td>
                      <td className="table-cell text-xs text-ink-600">{formatNumber(booking.trackingLink!.clicks)}</td>
                      <td className="table-cell text-xs text-ink-600">{stats.orders}</td>
                      <td className="table-cell text-xs font-semibold text-forest-800">{formatETB(stats.revenue, { compact: true })}</td>
                      <td className="table-cell">
                        <img src={`/api/qr/${booking.trackingLink!.code}`} alt="QR" className="h-9 w-9 rounded border border-stone-200 bg-white p-0.5" />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.6fr_1fr]">
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4">
            <div>
              <p className="font-display text-xl text-forest-900">Recently attributed orders</p>
              <p className="text-xs text-ink-400">Every match keeps its rule version and method.</p>
            </div>
            <span className="text-[11px] text-ink-400">{attributions.length} total</span>
          </div>
          {attributions.length === 0 ? (
            <div className="p-5">
              <EmptyState
                title="No attributed orders"
                description="Import a CSV of shop orders to run the attribution engine."
                action={user.role !== "CREATOR" ? <Link href="/attribution/import" className="btn-primary btn-sm">Import orders</Link> : undefined}
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px]">
                <thead className="table-head">
                  <tr>
                    <th className="px-5 py-3">Order</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Total</th>
                    <th className="px-4 py-3">Method</th>
                    <th className="px-4 py-3">Creator</th>
                    <th className="px-5 py-3">Attributed</th>
                  </tr>
                </thead>
                <tbody>
                  {attributions.slice(0, 12).map((item) => {
                    const orderStatus = labelOf(ORDER_STATUS, item.order.status);
                    return (
                      <tr key={item.id} className="transition hover:bg-cream-50/70">
                        <td className="table-cell">
                          <p className="font-mono text-[11px] font-semibold text-ink-800">{item.order.externalId}</p>
                          <Badge tone={orderStatus.tone}>{orderStatus.label}</Badge>
                        </td>
                        <td className="table-cell text-[11px] text-ink-500">{formatDate(item.order.orderDate)}</td>
                        <td className="table-cell text-xs text-ink-600">
                          {user.role === "CREATOR"
                            ? item.order.customerName.replace(/(?<=\w)\w+/g, "•")
                            : item.order.customerName}
                        </td>
                        <td className="table-cell text-xs text-ink-600">{formatETB(item.order.totalCents)}</td>
                        <td className="table-cell">
                          <Badge tone={item.method === "COUPON" ? "amber" : "blue"}>{item.method.toLowerCase()}</Badge>
                        </td>
                        <td className="table-cell text-xs text-ink-600">{item.booking.creator.user.name}</td>
                        <td className="table-cell text-xs font-semibold text-forest-800">{formatETB(item.attributedRevenueCents)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <div className="space-y-4">
          <Card className="p-5">
            <p className="font-display text-lg text-forest-900">Rule v1.0</p>
            <ol className="mt-3 space-y-2.5 text-xs leading-relaxed text-ink-500">
              <li><strong className="text-ink-800">1. Coupon wins.</strong> If the order coupon matches a campaign coupon, attribute to that collaboration.</li>
              <li><strong className="text-ink-800">2. Otherwise last click.</strong> Use the most recent tracked click within {CLICK_WINDOW_DAYS} days before the order.</li>
              <li><strong className="text-ink-800">3. No future clicks.</strong> Clicks after the order never count.</li>
              <li><strong className="text-ink-800">4. Cancellations and refunds.</strong> Cancelled orders are skipped; refunds reduce net attributed revenue.</li>
            </ol>
          </Card>

          {user.role !== "CREATOR" ? (
            <Card className="p-5">
              <p className="font-display text-lg text-forest-900">Re-run the engine</p>
              <p className="mt-1 text-xs leading-relaxed text-ink-400">
                New clicks or coupons can make previously unmatched orders eligible. Re-running only creates matches for
                unattributed orders; existing records are never overwritten.
              </p>
              <form action={retryUnattributed} className="mt-3">
                {user.role === "ADMIN" ? (
                  <select name="orgId" required className="input mb-2">
                    <option value="">Choose organization</option>
                    {orgs.map((org) => <option key={org.id} value={org.id}>{org.name}</option>)}
                  </select>
                ) : null}
                <button type="submit" className="btn-outline btn-sm w-full">
                  <RefreshCw className="h-3.5 w-3.5" /> Replay unattributed orders
                </button>
              </form>
            </Card>
          ) : null}

          <Card className="p-5">
            <p className="font-display text-lg text-forest-900">Export & reports</p>
            <p className="mt-1 text-xs text-ink-400">Download the attributed order table as CSV for reconciliation.</p>
            <a href="/api/analytics/export" className="btn-outline btn-sm mt-3 w-full">
              Download CSV <ArrowRight className="h-3.5 w-3.5" />
            </a>
            <p className="mt-2 text-[10px] text-ink-400">PDF campaign reports arrive in a later phase.</p>
          </Card>
        </div>
      </div>
    </div>
  );
}
