"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { audit, requireRole } from "@/lib/auth";
import { parseETBToCents } from "@/lib/money";

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

export async function createCampaign(formData: FormData) {
  const user = await requireRole("BRAND");
  const name = text(formData, "name");
  const goal = text(formData, "goal");
  const brief = text(formData, "brief");
  const budgetCents = parseETBToCents(text(formData, "budget"));
  const startRaw = text(formData, "startDate");
  const endRaw = text(formData, "endDate");
  const startDate = startRaw ? new Date(startRaw) : null;
  const endDate = endRaw ? new Date(endRaw) : null;

  if (
    !name ||
    !goal ||
    !brief ||
    !budgetCents ||
    !startDate ||
    !endDate ||
    Number.isNaN(startDate.getTime()) ||
    Number.isNaN(endDate.getTime()) ||
    endDate < startDate
  ) {
    redirect(`/campaigns/new?error=${encodeURIComponent("Complete every field and check the campaign dates.")}`);
  }

  const campaign = await db.campaign.create({
    data: {
      orgId: user.organizationId!,
      name,
      goal,
      brief,
      budgetCents,
      startDate,
      endDate,
      status: "ACTIVE",
    },
  });

  await audit({
    actorId: user.id,
    actorName: user.name,
    action: "CAMPAIGN_CREATED",
    entity: "Campaign",
    entityId: campaign.id,
    detail: `${name} · ETB ${(budgetCents / 100).toLocaleString()} budget.`,
  });

  revalidatePath("/campaigns");
  revalidatePath("/dashboard");
  redirect(`/campaigns/${campaign.id}`);
}

export async function updateCampaignStatus(formData: FormData) {
  const user = await requireRole("BRAND");
  const campaignId = text(formData, "campaignId");
  const status = text(formData, "status");
  if (!["ACTIVE", "PAUSED", "COMPLETED"].includes(status)) redirect("/campaigns");

  const campaign = await db.campaign.findFirst({
    where: { id: campaignId, orgId: user.organizationId! },
  });
  if (!campaign) redirect("/campaigns");

  await db.campaign.update({ where: { id: campaignId }, data: { status } });

  await audit({
    actorId: user.id,
    actorName: user.name,
    action: "CAMPAIGN_STATUS_CHANGED",
    entity: "Campaign",
    entityId: campaignId,
    detail: `Status changed to ${status}.`,
  });

  revalidatePath("/campaigns");
  revalidatePath(`/campaigns/${campaignId}`);
  revalidatePath("/dashboard");
}
