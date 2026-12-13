import "server-only";

import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { SESSION_COOKIE, signSession, verifySession, type SessionPayload } from "@/lib/session";

export type SessionUser = NonNullable<Awaited<ReturnType<typeof loadUser>>>;

async function loadUser(payload: SessionPayload) {
  return db.user.findUnique({
    where: { id: payload.sub },
    include: { creator: true, organization: true },
  });
}

export const getSessionPayload = cache(async (): Promise<SessionPayload | null> => {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifySession(token);
});

export const getCurrentUser = cache(async () => {
  const payload = await getSessionPayload();
  if (!payload) return null;
  return loadUser(payload);
});

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireRole(...roles: Array<"BRAND" | "CREATOR" | "ADMIN">) {
  const user = await requireUser();
  if (!roles.includes(user.role as "BRAND" | "CREATOR" | "ADMIN")) {
    redirect("/dashboard");
  }
  return user;
}

export async function setSession(payload: SessionPayload) {
  const token = await signSession(payload);
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSession() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

export function hashPassword(password: string) {
  return bcrypt.hash(password, 10);
}

export function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

export async function audit(input: {
  actorId?: string | null;
  actorName: string;
  action: string;
  entity: string;
  entityId: string;
  detail?: string;
}) {
  await db.auditLog.create({
    data: {
      actorId: input.actorId ?? null,
      actorName: input.actorName,
      action: input.action,
      entity: input.entity,
      entityId: input.entityId,
      detail: input.detail,
    },
  });
}

export async function notify(userId: string, title: string, body: string, href?: string) {
  await db.notification.create({ data: { userId, title, body, href } });
}
