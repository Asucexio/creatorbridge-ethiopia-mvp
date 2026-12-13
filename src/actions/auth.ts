"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import {
  audit,
  clearSession,
  hashPassword,
  setSession,
  verifyPassword,
} from "@/lib/auth";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function loginAction(formData: FormData) {
  const parsed = loginSchema.safeParse({
    email: String(formData.get("email") ?? "").trim().toLowerCase(),
    password: String(formData.get("password") ?? ""),
  });

  if (!parsed.success) {
    redirect(`/login?error=${encodeURIComponent("Enter a valid email address and password.")}`);
  }

  const user = await db.user.findUnique({
    where: { email: parsed.data.email },
    include: { creator: true },
  });

  if (!user || !(await verifyPassword(parsed.data.password, user.passwordHash))) {
    redirect(`/login?error=${encodeURIComponent("That email and password combination was not found.")}`);
  }

  await setSession({
    sub: user.id,
    role: user.role as "BRAND" | "CREATOR" | "ADMIN",
    orgId: user.organizationId,
    name: user.name,
    email: user.email,
  });

  redirect("/dashboard");
}

const registerSchema = z.object({
  name: z.string().min(2, "Enter your full name."),
  email: z.string().email("Enter a valid email address."),
  password: z.string().min(8, "Use at least 8 characters."),
  role: z.enum(["BRAND", "CREATOR"]),
  orgName: z.string().optional(),
  niche: z.string().optional(),
});

export async function registerAction(formData: FormData) {
  const parsed = registerSchema.safeParse({
    name: String(formData.get("name") ?? "").trim(),
    email: String(formData.get("email") ?? "").trim().toLowerCase(),
    password: String(formData.get("password") ?? ""),
    role: String(formData.get("role") ?? "BRAND"),
    orgName: String(formData.get("orgName") ?? "").trim(),
    niche: String(formData.get("niche") ?? "").trim(),
  });

  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "Check the form and try again.";
    redirect(`/register?error=${encodeURIComponent(message)}`);
  }

  const data = parsed.data;
  if (!data.email.includes(".")) {
    redirect(`/register?error=${encodeURIComponent("Enter a valid email address.")}`);
  }

  const existing = await db.user.findUnique({ where: { email: data.email } });
  if (existing) {
    redirect(`/register?error=${encodeURIComponent("An account with this email already exists.")}`);
  }

  if (data.role === "BRAND" && !data.orgName) {
    redirect(`/register?error=${encodeURIComponent("Brand accounts need an organization name.")}`);
  }

  const passwordHash = await hashPassword(data.password);
  const tones = ["forest", "amber", "clay", "purple", "blue"];

  const user = await db.user.create({
    data: {
      name: data.name,
      email: data.email,
      passwordHash,
      role: data.role,
      ...(data.role === "BRAND"
        ? {
            organization: {
              create: { name: data.orgName!, type: "BRAND" },
            },
          }
        : {
            creator: {
              create: {
                headline: "New creator on CreatorBridge",
                niche: data.niche || "Lifestyle",
                bio: "Tell brands about your content, your audience and the work you love doing.",
                location: "Addis Ababa",
                languages: "Amharic, English",
                platforms: JSON.stringify([]),
                avatarTone: tones[Math.floor(Math.random() * tones.length)],
                verificationStatus: "UNVERIFIED",
              },
            },
          }),
    },
    include: { creator: true },
  });

  await setSession({
    sub: user.id,
    role: user.role as "BRAND" | "CREATOR",
    orgId: user.organizationId,
    name: user.name,
    email: user.email,
  });

  await audit({
    actorId: user.id,
    actorName: user.name,
    action: "ACCOUNT_CREATED",
    entity: "User",
    entityId: user.id,
    detail: `Signed up as ${data.role.toLowerCase()}.`,
  });

  redirect(data.role === "CREATOR" ? "/dashboard" : "/dashboard");
}

export async function logoutAction() {
  await clearSession();
  redirect("/login");
}
