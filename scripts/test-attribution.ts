import assert from "node:assert/strict";
import {
  ATTRIBUTION_RULE_VERSION,
  attributeOrder,
  type ClickRecord,
  type CouponRecord,
  type EngineOrder,
} from "../src/lib/attribution/engine";

const DAY = 86_400_000;
const now = new Date("2026-03-31T12:00:00.000Z");

const order = (overrides: Partial<EngineOrder> = {}): EngineOrder => ({
  externalId: "TEST-1",
  orderDate: now,
  status: "COMPLETED",
  totalCents: 100_000,
  refundCents: 0,
  couponCode: null,
  ...overrides,
});

const click = (id: string, bookingId: string, daysAgo: number): ClickRecord => ({
  id,
  bookingId,
  createdAt: new Date(now.getTime() - daysAgo * DAY),
});

const coupons: CouponRecord[] = [{ code: "BEZA10", bookingId: "booking-coupon" }];
const clicks: ClickRecord[] = [
  click("click-old", "booking-old", 20),
  click("click-new", "booking-new", 2),
];

function run(name: string, fn: () => void) {
  fn();
  console.log(`ok  ${name}`);
}

run("rule version is pinned", () => {
  assert.equal(ATTRIBUTION_RULE_VERSION, "v1.0-coupon-first-30d");
});

run("coupon match wins over a recent click", () => {
  const decision = attributeOrder(order({ couponCode: "beza10" }), coupons, clicks);
  assert.equal(decision?.method, "COUPON");
  assert.equal(decision?.bookingId, "booking-coupon");
  assert.equal(decision?.attributedRevenueCents, 100_000);
});

run("last eligible click within 30 days wins", () => {
  const decision = attributeOrder(order(), coupons, clicks);
  assert.equal(decision?.method, "CLICK");
  assert.equal(decision?.bookingId, "booking-new");
  assert.equal(decision?.clickId, "click-new");
});

run("clicks older than 30 days are ignored", () => {
  const decision = attributeOrder(order(), coupons, [click("stale", "booking-stale", 31)]);
  assert.equal(decision, null);
});

run("clicks after the order never count", () => {
  const future = new Date(now.getTime() + 1 * DAY);
  const decision = attributeOrder(order(), coupons, [
    { id: "future", bookingId: "booking-x", createdAt: future },
  ]);
  assert.equal(decision, null);
});

run("cancelled orders are never attributed", () => {
  const decision = attributeOrder(order({ status: "CANCELLED", couponCode: "BEZA10" }), coupons, clicks);
  assert.equal(decision, null);
});

run("refunds reduce net attributed revenue but never go below zero", () => {
  const partial = attributeOrder(order({ refundCents: 25_000 }), coupons, []);
  const over = attributeOrder(order({ refundCents: 999_999 }), coupons, []);
  assert.equal(partial, null);
  assert.equal(over, null);

  const partialCoupon = attributeOrder(order({ couponCode: "BEZA10", refundCents: 25_000 }), coupons, []);
  const overCoupon = attributeOrder(order({ couponCode: "BEZA10", refundCents: 999_999 }), coupons, []);
  assert.equal(partialCoupon?.attributedRevenueCents, 75_000);
  assert.equal(overCoupon?.attributedRevenueCents, 0);
});

console.log("\nAll attribution rule tests passed.");
