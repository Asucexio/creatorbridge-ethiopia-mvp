import Link from "next/link";
import { ArrowDownToLine, CircleDollarSign, MousePointerClick, ShieldCheck, Target, TrendingUp } from "lucide-react";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getOrgAnalytics } from "@/lib/analytics";
import { formatETB, formatNumber, formatPercent } from "@/lib/money";
import { Avatar, Badge, Card, EmptyState, InfoNote, PageHeader, StatCard } from "@/components/ui";
import { RevenueTrendChart, RoasBarChart } from "@/components/charts";

export const metadata = { title: "Analytics" };

export default async function AnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ orgId?: string }>;
}) {
  const user = await requireUser();
  if (user.role === "CREATOR") redirect("/dashboard");

  const { orgId: orgParam } = await searchParams;
  let orgId = user.organizationId;
  let orgs: Array<{ id: string; name: string }> = [];

  if (user.role === "ADMIN") {
    orgs = await db.organization.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } });
    orgId = orgParam && orgs.some((org) => org.id === orgParam) ? orgParam : (orgs[0]?.id ?? null);
  }

  if (!orgId) {
    return (
      <div>
        <PageHeader title="Analytics" description="No organization data is available." />
        <EmptyState title="Nothing to analyse yet" description="Create a brand organization and a campaign to see attribution analytics." />
      </div>
    );
  }

  const [analytics, organization] = await Promise.all([
    getOrgAnalytics(orgId),
    db.organization.findUnique({ where: { id: orgId } }),
  ]);

  const { totals } = analytics;
  const campaignsWithAttribution = analytics.campaigns.filter((campaign) => campaign.attributedOrders > 0);

  return (
    <div>
      <PageHeader
        eyebrow="Analytics & reporting"
        title="Attribution performance"
        description={`How ${organization?.name ?? "your organization"} performed across creator campaigns, in ETB.`}
        actions={
          <>
            {user.role === "ADMIN" ? (
              <form>
                <select name="orgId" defaultValue={orgId} className="input w-56">
                  {orgs.map((org) => <option key={org.id} value={org.id}>{org.name}</option>)}
                </select>
                <button type="submit" className="btn-outline btn-sm mt-2 w-full">View organization</button>
              </form>
            ) : null}
            <a href="/api/analytics/export" className="btn-primary">
              <ArrowDownToLine className="h-4 w-4" /> Export CSV
            </a>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Attributed revenue" value={formatETB(totals.attributedRevenueCents)} sub={`${formatNumber(totals.attributedOrders)} attributed orders`} icon={<CircleDollarSign className="h-4 w-4" />} tone="green" />
        <StatCard label="ROAS" value={totals.roas !== null ? `${totals.roas.toFixed(2)}×` : "—"} sub={`Committed cost ${formatETB(totals.campaignCostCents, { compact: true })}`} icon={<TrendingUp className="h-4 w-4" />} tone="amber" />
        <StatCard label="Cost per attributed order" value={totals.cpaoCents !== null ? formatETB(totals.cpaoCents) : "—"} sub="Committed spend ÷ attributed orders" icon={<Target className="h-4 w-4" />} tone="blue" />
        <StatCard label="Click conversion" value={formatPercent(totals.conversionRate)} sub={`${formatNumber(totals.clicks)} tracked clicks`} icon={<MousePointerClick className="h-4 w-4" />} tone="purple" />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.5fr_1fr]">
        <Card className="p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="font-display text-xl text-forest-900">Attributed revenue trend</p>
              <p className="text-xs text-ink-400">Last six months · net of refunds</p>
            </div>
            <Badge tone="amber">ETB</Badge>
          </div>
          <div className="mt-4">
            <RevenueTrendChart data={analytics.monthly} />
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="font-display text-xl text-forest-900">ROAS by campaign</p>
              <p className="text-xs text-ink-400">Attributed revenue ÷ committed cost</p>
            </div>
            <Badge tone="green">{campaignsWithAttribution.length} campaigns</Badge>
          </div>
          <div className="mt-4">
            {campaignsWithAttribution.length === 0 ? (
              <EmptyState title="No campaign data" description="Import orders to populate ROAS by campaign." />
            ) : (
              <RoasBarChart data={campaignsWithAttribution.map((campaign) => ({ name: campaign.name, roas: campaign.roas }))} />
            )}
          </div>
        </Card>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.6fr_1fr]">
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4">
            <div>
              <p className="font-display text-xl text-forest-900">Campaign comparison</p>
              <p className="text-xs text-ink-400">Cost, attributed orders and return by campaign.</p>
            </div>
            <Link href="/campaigns" className="text-xs font-semibold text-forest-700 hover:underline">Campaigns</Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px]">
              <thead className="table-head">
                <tr>
                  <th className="px-5 py-3">Campaign</th>
                  <th className="px-4 py-3">Cost</th>
                  <th className="px-4 py-3">Orders</th>
                  <th className="px-4 py-3">Revenue</th>
                  <th className="px-4 py-3">ROAS</th>
                </tr>
              </thead>
              <tbody>
                {analytics.campaigns.map((campaign) => (
                  <tr key={campaign.id} className="transition hover:bg-cream-50/70">
                    <td className="table-cell">
                      <Link href={`/campaigns/${campaign.id}`} className="font-semibold text-ink-800 hover:text-forest-700">{campaign.name}</Link>
                      <p className="text-[10px] text-ink-400">{campaign.bookings} bookings</p>
                    </td>
                    <td className="table-cell text-xs text-ink-600">{formatETB(campaign.costCents, { compact: true })}</td>
                    <td className="table-cell text-xs text-ink-600">{campaign.attributedOrders}</td>
                    <td className="table-cell text-xs font-medium text-forest-800">{formatETB(campaign.attributedRevenueCents, { compact: true })}</td>
                    <td className="table-cell text-xs font-semibold text-ink-700">{campaign.roas !== null ? `${campaign.roas.toFixed(2)}×` : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <p className="font-display text-xl text-forest-900">Creator contribution</p>
            <ShieldCheck className="h-4 w-4 text-ink-300" />
          </div>
          <div className="mt-4 space-y-3">
            {analytics.creators.length === 0 ? (
              <p className="text-xs text-ink-400">No attributed creator activity yet.</p>
            ) : (
              analytics.creators.map((creator, index) => (
                <div key={creator.id} className="flex items-center gap-2.5">
                  <span className="w-4 text-center text-[11px] font-semibold text-ink-300">{index + 1}</span>
                  <Avatar name={creator.name} tone={creator.avatarTone} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-ink-800">{creator.name}</p>
                    <p className="text-[10px] text-ink-400">{creator.orders} attributed orders</p>
                  </div>
                  <p className="text-xs font-semibold text-forest-800">{formatETB(creator.revenueCents, { compact: true })}</p>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <InfoNote>
          <strong className="font-semibold">What these numbers mean.</strong> Attributed revenue sums orders matched by
          coupon or tracked click under rule v1.0, net of refunds. ROAS = attributed revenue ÷ committed booking cost.
          Cost per attributed order = committed cost ÷ attributed orders. Conversion = attributed orders ÷ tracked clicks.
        </InfoNote>
        <InfoNote>
          These metrics show attributed sales, not proven incremental sales or profit. A campaign may also influence
          customers who never used a coupon or clicked a tracked link.
        </InfoNote>
      </div>
    </div>
  );
}
