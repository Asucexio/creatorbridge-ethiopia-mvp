import { db } from "@/lib/db";

export type OrgAnalytics = {
  totals: {
    attributedOrders: number;
    attributedRevenueCents: number;
    campaignCostCents: number;
    clicks: number;
    conversionRate: number | null;
    cpaoCents: number | null;
    roas: number | null;
  };
  monthly: Array<{ label: string; revenue: number; orders: number }>;
  campaigns: Array<{
    id: string;
    name: string;
    status: string;
    bookings: number;
    costCents: number;
    attributedOrders: number;
    attributedRevenueCents: number;
    roas: number | null;
  }>;
  creators: Array<{
    id: string;
    name: string;
    niche: string;
    avatarTone: string;
    orders: number;
    revenueCents: number;
  }>;
};

const ACTIVE_COST_STATUSES = new Set(["ACCEPTED", "COMPLETED"]);

export async function getOrgAnalytics(orgId: string): Promise<OrgAnalytics> {
  const [campaigns, attributions] = await Promise.all([
    db.campaign.findMany({
      where: { orgId },
      include: {
        bookings: {
          include: {
            creator: { include: { user: true } },
            trackingLink: true,
          },
        },
      },
      orderBy: { startDate: "desc" },
    }),
    db.attribution.findMany({
      where: { order: { orgId } },
      include: {
        order: true,
        booking: { include: { creator: { include: { user: true } } } },
      },
    }),
  ]);

  const attributedOrders = attributions.length;
  const attributedRevenueCents = attributions.reduce(
    (sum, a) => sum + a.attributedRevenueCents,
    0,
  );
  let campaignCostCents = 0;
  let clicks = 0;
  const campaignRows = campaigns.map((campaign) => {
    const costCents = campaign.bookings
      .filter((b) => ACTIVE_COST_STATUSES.has(b.status))
      .reduce((sum, b) => sum + b.rateCents, 0);
    const campaignClicks = campaign.bookings.reduce(
      (sum, b) => sum + (b.trackingLink?.clicks ?? 0),
      0,
    );
    const campaignAttributions = attributions.filter(
      (a) => a.booking.campaignId === campaign.id,
    );
    const revenue = campaignAttributions.reduce((s, a) => s + a.attributedRevenueCents, 0);
    campaignCostCents += costCents;
    clicks += campaignClicks;
    return {
      id: campaign.id,
      name: campaign.name,
      status: campaign.status,
      bookings: campaign.bookings.length,
      costCents,
      attributedOrders: campaignAttributions.length,
      attributedRevenueCents: revenue,
      roas: costCents > 0 ? revenue / costCents : null,
    };
  });

  const now = new Date();
  const monthly: Array<{ label: string; revenue: number; orders: number }> = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const label = d.toLocaleDateString("en-GB", { month: "short" });
    const inMonth = attributions.filter((a) => {
      const od = new Date(a.order.orderDate);
      return od.getFullYear() === d.getFullYear() && od.getMonth() === d.getMonth();
    });
    monthly.push({
      label,
      revenue: inMonth.reduce((s, a) => s + a.attributedRevenueCents, 0) / 100,
      orders: inMonth.length,
    });
  }

  const creatorMap = new Map<
    string,
    { id: string; name: string; niche: string; avatarTone: string; orders: number; revenueCents: number }
  >();
  for (const a of attributions) {
    const creator = a.booking.creator;
    const current = creatorMap.get(creator.id) ?? {
      id: creator.id,
      name: creator.user.name,
      niche: creator.niche,
      avatarTone: creator.avatarTone,
      orders: 0,
      revenueCents: 0,
    };
    current.orders += 1;
    current.revenueCents += a.attributedRevenueCents;
    creatorMap.set(creator.id, current);
  }

  return {
    totals: {
      attributedOrders,
      attributedRevenueCents,
      campaignCostCents,
      clicks,
      conversionRate: clicks > 0 ? (attributedOrders / clicks) * 100 : null,
      cpaoCents: attributedOrders > 0 ? Math.round(campaignCostCents / attributedOrders) : null,
      roas: campaignCostCents > 0 ? attributedRevenueCents / campaignCostCents : null,
    },
    monthly,
    campaigns: campaignRows,
    creators: [...creatorMap.values()].sort((a, b) => b.revenueCents - a.revenueCents),
  };
}

export type CreatorAnalytics = {
  activeBookings: number;
  completedBookings: number;
  earningsConfirmedCents: number;
  earningsPendingCents: number;
  attributedOrders: number;
  attributedRevenueCents: number;
  rating: number;
  ratingCount: number;
};

export async function getCreatorAnalytics(creatorId: string): Promise<CreatorAnalytics> {
  const [profile, bookings, attributions] = await Promise.all([
    db.creatorProfile.findUnique({ where: { id: creatorId } }),
    db.booking.findMany({
      where: { creatorId },
      include: { payments: true },
    }),
    db.attribution.findMany({
      where: { booking: { creatorId } },
      include: { order: true },
    }),
  ]);

  const confirmed = bookings.flatMap((b) => b.payments).filter((p) => p.status === "CONFIRMED");
  const pending = bookings.flatMap((b) => b.payments).filter((p) => p.status === "PENDING" || p.status === "PAID");

  return {
    activeBookings: bookings.filter((b) => ["PENDING", "ACCEPTED", "COUNTERED"].includes(b.status)).length,
    completedBookings: bookings.filter((b) => b.status === "COMPLETED").length,
    earningsConfirmedCents: confirmed.reduce((s, p) => s + p.amountCents, 0),
    earningsPendingCents: pending.reduce((s, p) => s + p.amountCents, 0),
    attributedOrders: attributions.length,
    attributedRevenueCents: attributions.reduce((s, a) => s + a.attributedRevenueCents, 0),
    rating: profile?.ratingAvg ?? 0,
    ratingCount: profile?.ratingCount ?? 0,
  };
}
