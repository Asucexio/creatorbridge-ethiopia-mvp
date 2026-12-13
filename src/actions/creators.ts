"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { audit, notify, requireRole } from "@/lib/auth";
import { parseETBToCents } from "@/lib/money";

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

export async function toggleShortlist(formData: FormData) {
  const user = await requireRole("BRAND");
  const creatorId = text(formData, "creatorId");
  const orgId = user.organizationId!;
  const creator = await db.creatorProfile.findUnique({ where: { id: creatorId } });
  if (!creator) redirect("/creators");

  const existing = await db.shortlist.findUnique({
    where: { orgId_creatorId: { orgId, creatorId } },
  });

  if (existing) {
    await db.shortlist.delete({ where: { id: existing.id } });
  } else {
    await db.shortlist.create({ data: { orgId, creatorId } });
  }

  revalidatePath("/creators");
  revalidatePath(`/creators/${creatorId}`);
  revalidatePath("/shortlists");
}

export async function submitVerification() {
  const user = await requireRole("CREATOR");
  if (!user.creator) redirect("/dashboard");

  await db.creatorProfile.update({
    where: { id: user.creator.id },
    data: {
      verificationStatus: "PENDING",
      verificationSubmittedAt: new Date(),
      verificationNote: "Verification submitted by creator. Awaiting admin review.",
    },
  });

  const admins = await db.user.findMany({ where: { role: "ADMIN" } });
  for (const admin of admins) {
    await notify(
      admin.id,
      "New verification request",
      `${user.name} submitted a verification request.`,
      "/admin/verification",
    );
  }

  await audit({
    actorId: user.id,
    actorName: user.name,
    action: "VERIFICATION_SUBMITTED",
    entity: "CreatorProfile",
    entityId: user.creator.id,
    detail: "Creator submitted identity and audience review.",
  });

  revalidatePath("/dashboard");
  revalidatePath(`/creators/${user.creator.id}`);
  revalidatePath("/admin/verification");
}

export async function reviewVerification(formData: FormData) {
  const admin = await requireRole("ADMIN");
  const creatorId = text(formData, "creatorId");
  const decision = text(formData, "decision");
  const note = text(formData, "note");

  const creator = await db.creatorProfile.findUnique({
    where: { id: creatorId },
    include: { user: true },
  });
  if (!creator) redirect("/admin/verification");

  const approved = decision === "APPROVE";
  await db.creatorProfile.update({
    where: { id: creatorId },
    data: {
      verificationStatus: approved ? "VERIFIED" : "REJECTED",
      verified: approved,
      verificationNote: note || (approved ? "Approved by platform admin." : "Rejected by platform admin."),
    },
  });

  await notify(
    creator.userId,
    approved ? "Your creator profile is verified" : "Verification needs attention",
    approved
      ? "Your verified badge is now visible to brands on your public profile."
      : note || "The admin team could not verify your profile. You can update your details and submit again.",
    `/creators/${creatorId}`,
  );

  await audit({
    actorId: admin.id,
    actorName: admin.name,
    action: approved ? "CREATOR_VERIFIED" : "CREATOR_REJECTED",
    entity: "CreatorProfile",
    entityId: creatorId,
    detail: note || (approved ? "Approved." : "Rejected."),
  });

  revalidatePath("/admin/verification");
  revalidatePath(`/creators/${creatorId}`);
  revalidatePath("/creators");
}

export async function updateCreatorProfile(formData: FormData) {
  const user = await requireRole("CREATOR");
  if (!user.creator) redirect("/dashboard");

  const headline = text(formData, "headline");
  const niche = text(formData, "niche") || "Lifestyle";
  const bio = text(formData, "bio");
  const location = text(formData, "location") || "Addis Ababa";
  const languages = text(formData, "languages") || "Amharic, English";
  const platforms = text(formData, "platforms")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  const followers = Math.max(0, Number(text(formData, "followers")) || 0);
  const engagement = Math.max(0, Math.min(100, Number(text(formData, "engagement")) || 0));

  if (!headline || !bio) {
    redirect(`/profile/edit?error=${encodeURIComponent("Add a headline and a short bio.")}`);
  }

  await db.creatorProfile.update({
    where: { id: user.creator.id },
    data: {
      headline,
      niche,
      bio,
      location,
      languages,
      platforms: JSON.stringify(platforms),
      followers,
      engagement,
    },
  });

  const rates: Array<{ service: string; description: string; priceCents: number; deliveryDays: number }> = [];
  for (let i = 1; i <= 3; i++) {
    const service = text(formData, `rateService${i}`);
    const priceCents = parseETBToCents(text(formData, `ratePrice${i}`));
    const description = text(formData, `rateDescription${i}`);
    const deliveryDays = Math.max(1, Number(text(formData, `rateDays${i}`)) || 3);
    if (service && priceCents) {
      rates.push({ service, description, priceCents, deliveryDays });
    }
  }

  if (rates.length > 0) {
    await db.rateCard.deleteMany({ where: { creatorId: user.creator.id } });
    await db.rateCard.createMany({
      data: rates.map((rate) => ({ ...rate, creatorId: user.creator!.id })),
    });
  }

  await audit({
    actorId: user.id,
    actorName: user.name,
    action: "CREATOR_PROFILE_UPDATED",
    entity: "CreatorProfile",
    entityId: user.creator.id,
    detail: `Profile and ${rates.length} rate card items updated.`,
  });

  revalidatePath(`/creators/${user.creator.id}`);
  revalidatePath("/creators");
  revalidatePath("/dashboard");
  redirect(`/creators/${user.creator.id}?saved=1`);
}
