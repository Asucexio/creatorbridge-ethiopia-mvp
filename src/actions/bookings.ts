"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { audit, notify, requireRole, requireUser } from "@/lib/auth";
import { brandUserForOrg, loadBookingForUser } from "@/lib/booking-access";
import { parseETBToCents } from "@/lib/money";

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function dateValue(formData: FormData, key: string) {
  const raw = text(formData, key);
  const date = raw ? new Date(raw) : null;
  return date && !Number.isNaN(date.getTime()) ? date : null;
}

function codeSuffix(length = 4) {
  const alphabet = "abcdefghjkmnpqrstuvwxyz23456789";
  let out = "";
  for (let i = 0; i < length; i++) out += alphabet[Math.floor(Math.random() * alphabet.length)];
  return out;
}

async function ensureTrackingAssets(bookingId: string, creatorName: string, orgId: string) {
  const existing = await db.trackingLink.findUnique({ where: { bookingId } });
  if (existing) return existing;

  const slug = creatorName
    .toLowerCase()
    .split(" ")[0]
    .replace(/[^a-z0-9]/g, "")
    .slice(0, 14) || "creator";

  let code = `${slug}-${codeSuffix()}`;
  for (let i = 0; i < 5; i++) {
    const clash = await db.trackingLink.findUnique({ where: { code } });
    if (!clash) break;
    code = `${slug}-${codeSuffix(5)}`;
  }

  const link = await db.trackingLink.create({
    data: {
      bookingId,
      code,
      destinationUrl: `/track/${code}`,
    },
  });

  const base = creatorName.split(" ")[0].toUpperCase().replace(/[^A-Z]/g, "").slice(0, 7) || "CBR";
  let coupon = `${base}10`;
  for (let i = 0; i < 8; i++) {
    const clash = await db.coupon.findUnique({ where: { code: coupon } });
    if (!clash) break;
    coupon = `${base}${10 + Math.floor(Math.random() * 20)}${codeSuffix(1).toUpperCase()}`;
  }
  await db.coupon.create({
    data: { bookingId, code: coupon, discountPct: 10 },
  });

  const brand = await brandUserForOrg(orgId);
  if (brand) {
    await notify(
      brand.id,
      "Tracking assets ready",
      `${creatorName}'s collaboration now has tracking link and coupon (${coupon}).`,
      `/bookings/${bookingId}`,
    );
  }

  return link;
}

export async function createBooking(formData: FormData) {
  const user = await requireRole("BRAND");
  const creatorId = text(formData, "creatorId");
  const campaignId = text(formData, "campaignId");
  const scope = text(formData, "scope");
  const terms = text(formData, "terms");
  const deadline = dateValue(formData, "deadline");
  const rateCents = parseETBToCents(text(formData, "rate"));

  const campaign = await db.campaign.findFirst({
    where: { id: campaignId, orgId: user.organizationId! },
  });
  const creator = await db.creatorProfile.findUnique({
    where: { id: creatorId },
    include: { user: true },
  });

  if (!campaign || !creator || !deadline || !rateCents || !scope) {
    redirect(`/creators/${creatorId}?error=${encodeURIComponent("Choose a campaign, rate, scope and deadline.")}`);
  }

  const booking = await db.booking.create({
    data: {
      campaignId,
      creatorId,
      rateCents,
      scope,
      terms: terms || "Standard platform terms. 50% deposit on acceptance, balance on approval.",
      deadline,
      status: "PENDING",
      deliverables: {
        create: {
          title: scope,
          dueDate: deadline,
          status: "PENDING",
        },
      },
    },
  });

  await notify(
    creator.userId,
    "New booking request",
    `${user.organization?.name ?? "A brand"} invited you to ${campaign.name}.`,
    `/bookings/${booking.id}`,
  );

  await audit({
    actorId: user.id,
    actorName: user.name,
    action: "BOOKING_CREATED",
    entity: "Booking",
    entityId: booking.id,
    detail: `${creator.user.name} invited to ${campaign.name} at ETB ${(rateCents / 100).toLocaleString()}.`,
  });

  revalidatePath("/bookings");
  revalidatePath("/campaigns");
  redirect(`/bookings/${booking.id}`);
}

export async function respondBooking(formData: FormData) {
  const user = await requireUser();
  const bookingId = text(formData, "bookingId");
  const action = text(formData, "action");
  const booking = await loadBookingForUser(bookingId, user);
  if (!booking) redirect("/bookings");

  const isCreator = user.role === "CREATOR" && booking.creator.userId === user.id;
  const isBrand = user.role === "BRAND" && booking.campaign.orgId === user.organizationId;
  if (!isCreator && !isBrand && user.role !== "ADMIN") redirect("/bookings");

  const brand = await brandUserForOrg(booking.campaign.orgId);

  if (action === "ACCEPT") {
    if (!isCreator) redirect(`/bookings/${bookingId}`);
    await db.booking.update({
      where: { id: bookingId },
      data: { status: "ACCEPTED", counterRateCents: null, counterNote: null },
    });
    await ensureTrackingAssets(bookingId, booking.creator.user.name, booking.campaign.orgId);
    if (brand) {
      await notify(brand.id, "Booking accepted", `${user.name} accepted the booking for ${booking.campaign.name}.`, `/bookings/${bookingId}`);
    }
    await audit({
      actorId: user.id,
      actorName: user.name,
      action: "BOOKING_ACCEPTED",
      entity: "Booking",
      entityId: bookingId,
      detail: `Accepted at ETB ${(booking.rateCents / 100).toLocaleString()}.`,
    });
  } else if (action === "DECLINE") {
    if (!isCreator) redirect(`/bookings/${bookingId}`);
    await db.booking.update({ where: { id: bookingId }, data: { status: "DECLINED" } });
    if (brand) {
      await notify(brand.id, "Booking declined", `${user.name} declined the booking for ${booking.campaign.name}.`, `/bookings/${bookingId}`);
    }
    await audit({
      actorId: user.id,
      actorName: user.name,
      action: "BOOKING_DECLINED",
      entity: "Booking",
      entityId: bookingId,
      detail: "Creator declined the request.",
    });
  } else if (action === "COUNTER") {
    if (!isCreator) redirect(`/bookings/${bookingId}`);
    const counterRate = parseETBToCents(text(formData, "counterRate"));
    const note = text(formData, "counterNote");
    if (!counterRate) redirect(`/bookings/${bookingId}?error=${encodeURIComponent("Enter a counter rate.")}`);
    await db.booking.update({
      where: { id: bookingId },
      data: {
        status: "COUNTERED",
        counterRateCents: counterRate,
        counterNote: note || "Counter offer sent.",
      },
    });
    if (brand) {
      await notify(brand.id, "Counter offer received", `${user.name} countered at ETB ${(counterRate / 100).toLocaleString()}.`, `/bookings/${bookingId}`);
    }
    await audit({
      actorId: user.id,
      actorName: user.name,
      action: "BOOKING_COUNTERED",
      entity: "Booking",
      entityId: bookingId,
      detail: `Counter at ETB ${(counterRate / 100).toLocaleString()}.`,
    });
  } else if (action === "ACCEPT_COUNTER") {
    if (!isBrand) redirect(`/bookings/${bookingId}`);
    if (!booking.counterRateCents) redirect(`/bookings/${bookingId}`);
    await db.booking.update({
      where: { id: bookingId },
      data: {
        status: "ACCEPTED",
        rateCents: booking.counterRateCents,
        counterRateCents: null,
        counterNote: null,
      },
    });
    await ensureTrackingAssets(bookingId, booking.creator.user.name, booking.campaign.orgId);
    await notify(
      booking.creator.userId,
      "Counter offer accepted",
      `${user.organization?.name ?? "The brand"} accepted your counter offer. The collaboration is confirmed.`,
      `/bookings/${bookingId}`,
    );
    await audit({
      actorId: user.id,
      actorName: user.name,
      action: "COUNTER_ACCEPTED",
      entity: "Booking",
      entityId: bookingId,
      detail: `Brand accepted the creator's counter offer.`,
    });
  } else if (action === "DECLINE_COUNTER") {
    if (!isBrand) redirect(`/bookings/${bookingId}`);
    await db.booking.update({ where: { id: bookingId }, data: { status: "DECLINED" } });
    await notify(
      booking.creator.userId,
      "Counter offer declined",
      `${user.organization?.name ?? "The brand"} declined the counter offer on ${booking.campaign.name}.`,
      `/bookings/${bookingId}`,
    );
    await audit({
      actorId: user.id,
      actorName: user.name,
      action: "COUNTER_DECLINED",
      entity: "Booking",
      entityId: bookingId,
      detail: "Brand declined the creator's counter offer.",
    });
  } else if (action === "COMPLETE") {
    if (!isBrand) redirect(`/bookings/${bookingId}`);
    const deliverables = await db.deliverable.findMany({ where: { bookingId } });
    if (deliverables.length === 0 || deliverables.some((d) => d.status !== "APPROVED")) {
      redirect(`/bookings/${bookingId}?error=${encodeURIComponent("Approve every deliverable before completing the booking.")}`);
    }
    await db.booking.update({ where: { id: bookingId }, data: { status: "COMPLETED" } });
    await notify(
      booking.creator.userId,
      "Collaboration completed",
      `${booking.campaign.name} was marked complete. Your earnings history has been updated.`,
      `/bookings/${bookingId}`,
    );
    await audit({
      actorId: user.id,
      actorName: user.name,
      action: "BOOKING_COMPLETED",
      entity: "Booking",
      entityId: bookingId,
      detail: "All deliverables approved; booking completed.",
    });
  }

  revalidatePath("/bookings");
  revalidatePath(`/bookings/${bookingId}`);
  revalidatePath("/dashboard");
  revalidatePath("/analytics");
}

export async function submitDeliverable(formData: FormData) {
  const user = await requireUser();
  const bookingId = text(formData, "bookingId");
  const deliverableId = text(formData, "deliverableId");
  const contentUrl = text(formData, "contentUrl");
  const booking = await loadBookingForUser(bookingId, user);
  if (!booking) redirect("/deliverables");

  const isCreator = booking.creator.userId === user.id;
  if (!isCreator) redirect(`/bookings/${bookingId}`);

  await db.deliverable.update({
    where: { id: deliverableId },
    data: {
      status: "SUBMITTED",
      contentUrl: contentUrl || "https://example.com/submission",
      feedback: null,
    },
  });

  const brand = await brandUserForOrg(booking.campaign.orgId);
  if (brand) {
    await notify(brand.id, "Deliverable submitted", `${user.name} submitted work for ${booking.campaign.name}.`, `/bookings/${bookingId}`);
  }

  await audit({
    actorId: user.id,
    actorName: user.name,
    action: "DELIVERABLE_SUBMITTED",
    entity: "Deliverable",
    entityId: deliverableId,
    detail: contentUrl || "Content link submitted.",
  });

  revalidatePath(`/bookings/${bookingId}`);
  revalidatePath("/deliverables");
}

export async function reviewDeliverable(formData: FormData) {
  const user = await requireRole("BRAND");
  const bookingId = text(formData, "bookingId");
  const deliverableId = text(formData, "deliverableId");
  const decision = text(formData, "decision");
  const feedback = text(formData, "feedback");
  const booking = await loadBookingForUser(bookingId, user);
  if (!booking) redirect("/deliverables");

  const approved = decision === "APPROVE";
  await db.deliverable.update({
    where: { id: deliverableId },
    data: {
      status: approved ? "APPROVED" : "REVISION",
      feedback: feedback || (approved ? "Approved." : "Please revise and resubmit."),
    },
  });

  await notify(
    booking.creator.userId,
    approved ? "Deliverable approved" : "Revision requested",
    approved
      ? `Your work for ${booking.campaign.name} was approved.`
      : `The brand requested a revision on ${booking.campaign.name}.`,
    `/bookings/${bookingId}`,
  );

  await audit({
    actorId: user.id,
    actorName: user.name,
    action: approved ? "DELIVERABLE_APPROVED" : "REVISION_REQUESTED",
    entity: "Deliverable",
    entityId: deliverableId,
    detail: feedback || (approved ? "Approved." : "Revision requested."),
  });

  revalidatePath(`/bookings/${bookingId}`);
  revalidatePath("/deliverables");
  revalidatePath("/dashboard");
}

export async function sendMessage(formData: FormData) {
  const user = await requireUser();
  const bookingId = text(formData, "bookingId");
  const body = text(formData, "body");
  if (!body) redirect(`/bookings/${bookingId}`);
  const booking = await loadBookingForUser(bookingId, user);
  if (!booking) redirect("/bookings");

  await db.message.create({
    data: { bookingId, senderId: user.id, body },
  });

  const recipientId =
    booking.creator.userId === user.id
      ? (await brandUserForOrg(booking.campaign.orgId))?.id
      : booking.creator.userId;

  if (recipientId) {
    await notify(
      recipientId,
      "New message",
      `${user.name}: ${body.length > 90 ? `${body.slice(0, 90)}…` : body}`,
      `/bookings/${bookingId}`,
    );
  }

  revalidatePath(`/bookings/${bookingId}`);
}

export async function addPayment(formData: FormData) {
  const user = await requireRole("BRAND");
  const bookingId = text(formData, "bookingId");
  const milestone = text(formData, "milestone") || "Payment milestone";
  const amountCents = parseETBToCents(text(formData, "amount"));
  const reference = text(formData, "reference");
  const booking = await loadBookingForUser(bookingId, user);
  if (!booking) redirect("/payments");
  if (!amountCents) redirect(`/bookings/${bookingId}?error=${encodeURIComponent("Enter a valid amount.")}`);

  await db.payment.create({
    data: {
      bookingId,
      milestone,
      amountCents,
      status: "PENDING",
      reference: reference || null,
    },
  });

  await notify(
    booking.creator.userId,
    "Payment milestone added",
    `${user.organization?.name ?? "A brand"} added a payment of ETB ${(amountCents / 100).toLocaleString()} (pending).`,
    `/bookings/${bookingId}`,
  );

  await audit({
    actorId: user.id,
    actorName: user.name,
    action: "PAYMENT_MILESTONE_ADDED",
    entity: "Payment",
    entityId: bookingId,
    detail: `${milestone} · ETB ${(amountCents / 100).toLocaleString()}.`,
  });

  revalidatePath(`/bookings/${bookingId}`);
  revalidatePath("/payments");
}

export async function updatePaymentStatus(formData: FormData) {
  const user = await requireUser();
  const bookingId = text(formData, "bookingId");
  const paymentId = text(formData, "paymentId");
  const status = text(formData, "status");
  const reference = text(formData, "reference");
  const proofUrl = text(formData, "proofUrl");
  if (!["PENDING", "PAID", "CONFIRMED", "DISPUTED"].includes(status)) redirect("/payments");

  const booking = await loadBookingForUser(bookingId, user);
  if (!booking) redirect("/payments");

  if (user.role === "CREATOR" && status !== "CONFIRMED" && status !== "DISPUTED") {
    redirect(`/bookings/${bookingId}`);
  }

  await db.payment.update({
    where: { id: paymentId },
    data: {
      status,
      ...(reference ? { reference } : {}),
      ...(proofUrl ? { proofUrl } : {}),
    },
  });

  const recipientId =
    booking.creator.userId === user.id
      ? (await brandUserForOrg(booking.campaign.orgId))?.id
      : booking.creator.userId;

  if (recipientId) {
    await notify(
      recipientId,
      `Payment marked ${status.toLowerCase()}`,
      `Payment status updated for ${booking.campaign.name}.`,
      `/bookings/${bookingId}`,
    );
  }

  await audit({
    actorId: user.id,
    actorName: user.name,
    action: `PAYMENT_${status}`,
    entity: "Payment",
    entityId: paymentId,
    detail: `Payment status changed to ${status}.`,
  });

  revalidatePath(`/bookings/${bookingId}`);
  revalidatePath("/payments");
  revalidatePath("/dashboard");
}
