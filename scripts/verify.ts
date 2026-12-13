import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

async function main() {
  const [
    users,
    creators,
    organizations,
    campaigns,
    bookings,
    deliverables,
    payments,
    trackingLinks,
    clicks,
    orders,
    attributions,
    importBatches,
    notifications,
    auditLogs,
  ] = await Promise.all([
    db.user.count(),
    db.creatorProfile.count(),
    db.organization.count(),
    db.campaign.count(),
    db.booking.count(),
    db.deliverable.count(),
    db.payment.count(),
    db.trackingLink.count(),
    db.click.count(),
    db.order.count(),
    db.attribution.count(),
    db.importBatch.count(),
    db.notification.count(),
    db.auditLog.count(),
  ]);

  const demo = await db.user.findUnique({ where: { email: "brand@ethiofresh.et" } });
  const sampleAttribution = await db.attribution.findFirst({
    include: { order: true, booking: { include: { creator: { include: { user: true } } } } },
    orderBy: { createdAt: "desc" },
  });

  console.log({
    users,
    creators,
    organizations,
    campaigns,
    bookings,
    deliverables,
    payments,
    trackingLinks,
    clicks,
    orders,
    attributions,
    importBatches,
    notifications,
    auditLogs,
    demoBrandPasswordHash: demo?.passwordHash.slice(0, 7),
    sampleAttribution: sampleAttribution
      ? {
          order: sampleAttribution.order.externalId,
          method: sampleAttribution.method,
          ruleVersion: sampleAttribution.ruleVersion,
          revenueCents: sampleAttribution.attributedRevenueCents,
          creator: sampleAttribution.booking.creator.user.name,
        }
      : null,
  });
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
