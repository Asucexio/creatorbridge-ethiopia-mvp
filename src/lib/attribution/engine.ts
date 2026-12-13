/**
 * CreatorBridge attribution engine — a pure, independently testable module.
 *
 * Rule version v1.0 (documented and immutable per attribution record):
 *  1. A coupon match always wins, regardless of clicks.
 *  2. Otherwise, the last eligible tracked click in the 30 days before the order wins.
 *  3. Clicks after the order never count.
 *  4. Cancelled orders are not attributed. Refunded orders keep their attribution
 *     record but attributed revenue is reduced by the refund (never below zero).
 *
 * The engine never guesses causation. It reports attributed sales under these
 * documented rules only.
 */

export const ATTRIBUTION_RULE_VERSION = "v1.0-coupon-first-30d";
export const CLICK_WINDOW_DAYS = 30;

export type EngineOrder = {
  externalId: string;
  orderDate: Date;
  status: string;
  totalCents: number;
  refundCents: number;
  couponCode?: string | null;
};

export type CouponRecord = { code: string; bookingId: string };
export type ClickRecord = { id: string; bookingId: string; createdAt: Date };

export type AttributionDecision = {
  method: "COUPON" | "CLICK";
  bookingId: string;
  clickId?: string;
  attributedRevenueCents: number;
  reason: string;
};

export function normalizeCode(code: string | null | undefined) {
  return (code ?? "").trim().toUpperCase();
}

export function isAttributableStatus(status: string) {
  return status !== "CANCELLED";
}

export function netRevenueCents(order: EngineOrder) {
  if (order.status === "CANCELLED") return 0;
  return Math.max(0, order.totalCents - Math.max(0, order.refundCents));
}

export function attributeOrder(
  order: EngineOrder,
  coupons: CouponRecord[],
  clicks: ClickRecord[],
): AttributionDecision | null {
  if (!isAttributableStatus(order.status)) return null;
  const revenue = netRevenueCents(order);

  const coupon = normalizeCode(order.couponCode);
  if (coupon) {
    const match = coupons.find((c) => normalizeCode(c.code) === coupon);
    if (match) {
      return {
        method: "COUPON",
        bookingId: match.bookingId,
        attributedRevenueCents: revenue,
        reason: `Coupon ${coupon} matched at checkout.`,
      };
    }
  }

  const orderTs = order.orderDate.getTime();
  const windowStart = orderTs - CLICK_WINDOW_DAYS * 86_400_000;
  const eligible = clicks
    .filter((click) => {
      const ts = click.createdAt.getTime();
      return ts <= orderTs && ts >= windowStart;
    })
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

  const lastClick = eligible[0];
  if (lastClick) {
    return {
      method: "CLICK",
      bookingId: lastClick.bookingId,
      clickId: lastClick.id,
      attributedRevenueCents: revenue,
      reason: `Last tracked click within ${CLICK_WINDOW_DAYS} days (${lastClick.createdAt.toISOString().slice(0, 10)}).`,
    };
  }

  return null;
}
