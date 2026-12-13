import { db } from "@/lib/db";
import type { SessionUser } from "@/lib/auth";

export async function loadBookingForUser(bookingId: string, user: SessionUser) {
  const booking = await db.booking.findUnique({
    where: { id: bookingId },
    include: {
      campaign: { include: { organization: true } },
      creator: { include: { user: true } },
      coupon: true,
      trackingLink: true,
    },
  });
  if (!booking) return null;
  if (user.role === "ADMIN") return booking;
  if (user.role === "BRAND" && booking.campaign.orgId === user.organizationId) return booking;
  if (user.role === "CREATOR" && booking.creator.userId === user.id) return booking;
  return null;
}

export async function loadOrgForUser(user: SessionUser) {
  if (user.role === "BRAND" && user.organizationId) {
    return db.organization.findUnique({ where: { id: user.organizationId } });
  }
  return null;
}

export async function brandUserForOrg(orgId: string) {
  return db.user.findFirst({
    where: { organizationId: orgId, role: "BRAND" },
    orderBy: { createdAt: "asc" },
  });
}
