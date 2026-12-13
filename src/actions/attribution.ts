"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { audit, requireUser } from "@/lib/auth";
import { parseOrdersCsv } from "@/lib/attribution/csv";
import {
  ATTRIBUTION_RULE_VERSION,
  attributeOrder,
  type ClickRecord,
  type CouponRecord,
} from "@/lib/attribution/engine";

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

async function orgAttributionInputs(orgId: string) {
  const bookings = await db.booking.findMany({
    where: { campaign: { orgId } },
    include: { coupon: true, trackingLink: { include: { clickEvents: true } } },
  });

  const coupons: CouponRecord[] = bookings
    .filter((b) => b.coupon)
    .map((b) => ({ code: b.coupon!.code, bookingId: b.id }));

  const clicks: ClickRecord[] = [];
  for (const booking of bookings) {
    for (const event of booking.trackingLink?.clickEvents ?? []) {
      clicks.push({ id: event.id, bookingId: booking.id, createdAt: event.createdAt });
    }
  }

  return { coupons, clicks };
}

export async function importOrders(formData: FormData) {
  const user = await requireUser();
  if (user.role === "CREATOR") redirect("/attribution");

  const orgId = user.role === "BRAND" ? user.organizationId : text(formData, "orgId");
  if (!orgId) {
    redirect(`/attribution/import?error=${encodeURIComponent("Choose an organization to import orders for.")}`);
  }

  const org = await db.organization.findUnique({ where: { id: orgId } });
  if (!org) redirect(`/attribution/import?error=${encodeURIComponent("Organization not found.")}`);

  const file = formData.get("file");
  let csv = text(formData, "csv");
  let filename = text(formData, "filename") || "pasted_orders.csv";

  if (file instanceof File && file.size > 0) {
    if (file.size > 2_000_000) {
      redirect(`/attribution/import?error=${encodeURIComponent("CSV files must be under 2 MB for this MVP.")}`);
    }
    csv = await file.text();
    filename = file.name;
  }

  const parsed = parseOrdersCsv(csv);
  if (parsed.rows.length === 0) {
    const message = parsed.errors[0] ?? "No valid rows found in the CSV.";
    redirect(`/attribution/import?error=${encodeURIComponent(message)}`);
  }

  const { coupons, clicks } = await orgAttributionInputs(orgId);
  let imported = 0;
  let skipped = 0;
  let attributed = 0;

  for (const row of parsed.rows) {
    const existing = await db.order.findUnique({
      where: { orgId_externalId: { orgId, externalId: row.externalId } },
    });
    if (existing) {
      skipped += 1;
      continue;
    }

    const order = await db.order.create({
      data: {
        orgId,
        externalId: row.externalId,
        orderDate: row.orderDate,
        customerName: row.customerName,
        totalCents: row.totalCents,
        refundCents: row.refundCents,
        status: row.status,
        couponCode: row.couponCode,
      },
    });
    imported += 1;

    const decision = attributeOrder(
      {
        externalId: row.externalId,
        orderDate: row.orderDate,
        status: row.status,
        totalCents: row.totalCents,
        refundCents: row.refundCents,
        couponCode: row.couponCode,
      },
      coupons,
      clicks,
    );

    if (decision) {
      await db.attribution.create({
        data: {
          orderId: order.id,
          bookingId: decision.bookingId,
          method: decision.method,
          ruleVersion: ATTRIBUTION_RULE_VERSION,
          attributedRevenueCents: decision.attributedRevenueCents,
          clickId: decision.clickId ?? null,
        },
      });
      attributed += 1;
    }
  }

  const batch = await db.importBatch.create({
    data: {
      orgId,
      filename,
      rows: parsed.rows.length + parsed.errors.length,
      imported,
      skipped,
      attributed,
      errors: parsed.errors.length ? parsed.errors.slice(0, 8).join("\n") : null,
    },
  });

  await audit({
    actorId: user.id,
    actorName: user.name,
    action: "ORDERS_IMPORTED",
    entity: "ImportBatch",
    entityId: batch.id,
    detail: `${imported} imported, ${skipped} duplicates skipped, ${attributed} attributed.`,
  });

  revalidatePath("/attribution");
  revalidatePath("/analytics");
  revalidatePath("/dashboard");
  redirect(`/attribution/import?batch=${batch.id}`);
}

export async function retryUnattributed(formData: FormData) {
  const user = await requireUser();
  if (user.role === "CREATOR") redirect("/attribution");

  const orgId = user.role === "BRAND" ? user.organizationId : text(formData, "orgId");
  if (!orgId) redirect("/attribution");

  const orders = await db.order.findMany({
    where: { orgId, attribution: null },
  });
  if (orders.length === 0) redirect("/attribution?replayed=0");

  const { coupons, clicks } = await orgAttributionInputs(orgId);
  let created = 0;

  for (const order of orders) {
    const decision = attributeOrder(
      {
        externalId: order.externalId,
        orderDate: order.orderDate,
        status: order.status,
        totalCents: order.totalCents,
        refundCents: order.refundCents,
        couponCode: order.couponCode,
      },
      coupons,
      clicks,
    );
    if (!decision) continue;
    await db.attribution.create({
      data: {
        orderId: order.id,
        bookingId: decision.bookingId,
        method: decision.method,
        ruleVersion: ATTRIBUTION_RULE_VERSION,
        attributedRevenueCents: decision.attributedRevenueCents,
        clickId: decision.clickId ?? null,
      },
    });
    created += 1;
  }

  revalidatePath("/attribution");
  revalidatePath("/analytics");
  redirect(`/attribution?replayed=${created}`);
}
