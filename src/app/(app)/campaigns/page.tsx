import Link from "next/link";
import { ArrowRight, CircleDollarSign, Megaphone, Plus, TrendingUp } from "lucide-react";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getOrgAnalytics } from "@/lib/analytics";
import { formatDate, formatETB } from "@/lib/money";
import { CAMPAIGN_STATUS, labelOf } from "@/lib/status";
import { Badge, Card, EmptyState, PageHeader, Progress, StatCard } from "@/components/ui";

export const metadata = { title: "Campaigns" };

const COST_STATUSES = new Set(["ACCEPTED", "COMPLETED"]);

export default async function CampaignsPage() {
  const user = await requireUser();
  if (user.role === "CREATOR") redirect("/dashboard");

  const campaigns = await db.campaign.findMany({
    where: user.role === "BRAND" ? { orgId: user.organizationId! } : {},
    include: {
      organization: true,
      bookings: { select: { id: true, rateCents: true, status: true } },
    },
    orderBy: { startDate: "desc" },
  });

  const attributions = await db.attribution.findMany({
    where: {
      booking: {
        campaignId: { in: campaigns.map((campaign) => campaign.id) },
      },
    },
    select: { attributedRevenueCents: true, booking: { select: { campaignId: true } } },
  });

  const revenueByCampaign = new Map<string, { revenue: number; orders: number }>();
  for (const attribution of attributions) {
    const current = revenueByCampaign.get(attribution.booking.campaignId) ?? { revenue: 0, orders: 0 };
    current.revenue += attribution.attributedRevenueCents;
    current.orders += 1;
    revenueByCampaign.set(attribution.booking.campaignId, current);
  }

  const rows = campaigns.map((campaign) => {
    const cost = campaign.bookings
      .filter((booking) => COST_STATUSES.has(booking.status))
      .reduce((sum, booking) => sum + booking.rateCents, 0);
    const attributed = revenueByCampaign.get(campaign.id) ?? { revenue: 0, orders: 0 };
    return {
      ...campaign,
      cost,
      attributedRevenue: attributed.revenue,
      attributedOrders: attributed.orders,
      roas: cost > 0 ? attributed.revenue / cost : null,
    };
  });

  const active = rows.filter((campaign) => campaign.status === "ACTIVE").length;
  const totalBudget = rows.reduce((sum, campaign) => sum + campaign.budgetCents, 0);
  const totalRevenue = rows.reduce((sum, campaign) => sum + campaign.attributedRevenue, 0);
  const totalCost = rows.reduce((sum, campaign) => sum + campaign.cost, 0);

  return (
    <div>
      <PageHeader
        eyebrow={user.role === "ADMIN" ? "Platform campaigns" : "Campaign workspace"}
        title="Campaigns"
        description={
          user.role === "ADMIN"
            ? "Every campaign across CreatorBridge organizations, with attributed performance."
            : "Create a campaign, invite creators, and follow delivery and attributed sales in one place."
        }
        actions={
          user.role === "BRAND" ? (
            <Link href="/campaigns/new" className="btn-primary">
              <Plus className="h-4 w-4" /> New campaign
            </Link>
          ) : null
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Campaigns" value={rows.length} sub={`${active} currently active`} icon={<Megaphone className="h-4 w-4" />} tone="green" />
        <StatCard label="Planned budget" value={formatETB(totalBudget, { compact: true })} sub="Across all campaigns" icon={<CircleDollarSign className="h-4 w-4" />} tone="amber" />
        <StatCard label="Committed spend" value={formatETB(totalCost, { compact: true })} sub="Accepted and completed bookings" icon={<TrendingUp className="h-4 w-4" />} tone="blue" />
        <StatCard
          label="Attributed revenue"
          value={formatETB(totalRevenue, { compact: true })}
          sub={totalCost > 0 ? `${(totalRevenue / totalCost).toFixed(2)}× blended ROAS` : "No committed spend yet"}
          icon={<TrendingUp className="h-4 w-4" />}
          tone="purple"
        />
      </div>

      <Card className="mt-6 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4">
          <p className="font-display text-xl text-forest-900">All campaigns</p>
          <span className="text-[11px] text-ink-400">Attribution rule v1.0</span>
        </div>

        {rows.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={<Megaphone className="h-5 w-5" />}
              title="No campaigns yet"
              description="Create a campaign to start booking creators."
              action={<Link href="/campaigns/new" className="btn-primary btn-sm">Create campaign</Link>}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px]">
              <thead className="table-head">
                <tr>
                  <th className="px-5 py-3">Campaign</th>
                  {user.role === "ADMIN" ? <th className="px-4 py-3">Organization</th> : null}
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Budget</th>
                  <th className="px-4 py-3">Committed</th>
                  <th className="px-4 py-3">Bookings</th>
                  <th className="px-4 py-3">Attributed</th>
                  <th className="px-4 py-3">ROAS</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody>
                {rows.map((campaign) => {
                  const status = labelOf(CAMPAIGN_STATUS, campaign.status);
                  return (
                    <tr key={campaign.id} className="transition hover:bg-cream-50/70">
                      <td className="table-cell">
                        <Link href={`/campaigns/${campaign.id}`} className="font-semibold text-ink-800 hover:text-forest-700">
                          {campaign.name}
                        </Link>
                        <p className="mt-0.5 text-[11px] text-ink-400">
                          {formatDate(campaign.startDate)} – {formatDate(campaign.endDate)}
                        </p>
                      </td>
                      {user.role === "ADMIN" ? (
                        <td className="table-cell text-ink-500">{campaign.organization.name}</td>
                      ) : null}
                      <td className="table-cell"><Badge tone={status.tone}>{status.label}</Badge></td>
                      <td className="table-cell font-medium text-ink-700">{formatETB(campaign.budgetCents, { compact: true })}</td>
                      <td className="table-cell">
                        <p className="text-ink-700">{formatETB(campaign.cost, { compact: true })}</p>
                        <div className="mt-1 w-24"><Progress value={campaign.budgetCents > 0 ? (campaign.cost / campaign.budgetCents) * 100 : 0} /></div>
                      </td>
                      <td className="table-cell text-ink-600">{campaign.bookings.length}</td>
                      <td className="table-cell">
                        <p className="font-medium text-forest-800">{formatETB(campaign.attributedRevenue, { compact: true })}</p>
                        <p className="text-[10px] text-ink-400">{campaign.attributedOrders} orders</p>
                      </td>
                      <td className="table-cell font-semibold text-ink-700">{campaign.roas !== null ? `${campaign.roas.toFixed(2)}×` : "—"}</td>
                      <td className="table-cell text-right">
                        <Link href={`/campaigns/${campaign.id}`} className="btn-ghost btn-sm">
                          Open <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
