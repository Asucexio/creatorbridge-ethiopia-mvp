import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";

function csvCell(value: string | number | null | undefined) {
  const text = String(value ?? "");
  if (/[",\n]/.test(text)) return `"${text.replaceAll('"', '""')}"`;
  return text;
}

export async function GET() {
  const user = await requireUser();

  const attributions = await db.attribution.findMany({
    where:
      user.role === "CREATOR"
        ? { booking: { creator: { userId: user.id } } }
        : user.role === "BRAND"
          ? { booking: { campaign: { orgId: user.organizationId! } } }
          : {},
    include: {
      order: true,
      booking: {
        include: {
          creator: { include: { user: true } },
          campaign: { include: { organization: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const header = [
    "external_id",
    "order_date",
    "customer_name",
    "status",
    "total_etb",
    "refund_etb",
    "coupon_code",
    "method",
    "rule_version",
    "attributed_revenue_etb",
    "creator",
    "campaign",
    "organization",
  ];

  const rows = attributions.map((item) => {
    const masked =
      user.role === "CREATOR"
        ? item.order.customerName.replace(/(?<=\w)\w+/g, "•")
        : item.order.customerName;
    return [
      item.order.externalId,
      item.order.orderDate.toISOString().slice(0, 10),
      masked,
      item.order.status,
      (item.order.totalCents / 100).toFixed(2),
      (item.order.refundCents / 100).toFixed(2),
      item.order.couponCode ?? "",
      item.method,
      item.ruleVersion,
      (item.attributedRevenueCents / 100).toFixed(2),
      item.booking.creator.user.name,
      item.booking.campaign.name,
      item.booking.campaign.organization.name,
    ].map(csvCell);
  });

  const csv = [header.join(","), ...rows.map((row) => row.join(","))].join("\n");

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="creatorbridge_attributed_orders_${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
