import { PrismaClient } from "@prisma/client";
import { SignJWT } from "jose";

const db = new PrismaClient();
const secret = new TextEncoder().encode(
  process.env.AUTH_SECRET ?? "creatorbridge-dev-secret-change-me-please-0123456789",
);
const base = process.env.BASE_URL ?? "http://localhost:3000";

async function waitForServer() {
  for (let i = 0; i < 90; i++) {
    try {
      const res = await fetch(base, { redirect: "manual" });
      if (res.status < 500) return;
    } catch {
      // not ready
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  throw new Error("Server did not start");
}

async function sessionFor(email) {
  const user = await db.user.findUnique({ where: { email } });
  if (!user) throw new Error(`Missing user ${email}`);
  return new SignJWT({
    sub: user.id,
    role: user.role,
    orgId: user.organizationId,
    name: user.name,
    email: user.email,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret);
}

async function check(label, path, token) {
  const res = await fetch(`${base}${path}`, {
    headers: token ? { cookie: `cb_session=${token}` } : {},
    redirect: "manual",
  });
  const text = await res.text();
  const bad =
    res.status >= 400 ||
    text.includes("Application error") ||
    text.includes("Internal Server Error") ||
    text.includes("__next_error__");
  console.log(`${bad ? "FAIL" : "ok  "} ${res.status} ${label.padEnd(28)} ${path}`);
  if (bad) {
    console.log(text.slice(0, 1200).replace(/\s+/g, " "));
  }
  return !bad;
}

async function main() {
  await waitForServer();
  const brand = await sessionFor("brand@ethiofresh.et");
  const creator = await sessionFor("beza@creatorbridge.et");
  const admin = await sessionFor("admin@creatorbridge.et");

  const campaign = await db.campaign.findFirst({ where: { orgId: (await db.user.findUnique({ where: { email: "brand@ethiofresh.et" } })).organizationId } });
  const booking = await db.booking.findFirst({ where: { campaign: { orgId: (await db.user.findUnique({ where: { email: "brand@ethiofresh.et" } })).organizationId } } });
  const beza = await db.creatorProfile.findFirst({ where: { user: { email: "beza@creatorbridge.et" } } });
  const link = await db.trackingLink.findFirst();
  const batch = await db.importBatch.findFirst();

  const tests = [
    ["landing", "/", null],
    ["login", "/login", null],
    ["register", "/register", null],
    ["track landing", `/track/${link.code}`, null],
    ["qr svg", `/api/qr/${link.code}`, null],
    ["brand dashboard", "/dashboard", brand],
    ["discovery", "/creators", brand],
    ["creator profile", `/creators/${beza.id}`, brand],
    ["shortlists", "/shortlists", brand],
    ["campaigns", "/campaigns", brand],
    ["campaign detail", `/campaigns/${campaign.id}`, brand],
    ["new campaign", "/campaigns/new", brand],
    ["bookings", "/bookings", brand],
    ["booking detail", `/bookings/${booking.id}`, brand],
    ["deliverables", "/deliverables", brand],
    ["payments", "/payments", brand],
    ["attribution", "/attribution", brand],
    ["import", "/attribution/import", brand],
    ["import report", `/attribution/import?batch=${batch.id}`, brand],
    ["analytics", "/analytics", brand],
    ["notifications", "/notifications", brand],
    ["creator dashboard", "/dashboard", creator],
    ["creator bookings", "/bookings", creator],
    ["creator deliverables", "/deliverables", creator],
    ["creator payments", "/payments", creator],
    ["creator attribution", "/attribution", creator],
    ["creator profile self", `/creators/${beza.id}`, creator],
    ["creator edit", "/profile/edit", creator],
    ["admin dashboard", "/dashboard", admin],
    ["verification", "/admin/verification", admin],
    ["accounts", "/admin/users", admin],
    ["audit", "/admin/audit", admin],
    ["admin campaigns", "/campaigns", admin],
    ["admin analytics", "/analytics", admin],
    ["export csv", "/api/analytics/export", brand],
  ];

  let failures = 0;
  for (const [label, path, token] of tests) {
    const ok = await check(label, path, token);
    if (!ok) failures++;
  }

  // Tracking link redirect + click increment
  const before = await db.trackingLink.findUnique({ where: { id: link.id } });
  const res = await fetch(`${base}/r/${link.code}`, { redirect: "manual", headers: { referer: "https://instagram.com" } });
  const after = await db.trackingLink.findUnique({ where: { id: link.id } });
  const redirectOk = [302, 307].includes(res.status) && after.clicks === before.clicks + 1;
  console.log(`${redirectOk ? "ok  " : "FAIL"} ${res.status} tracking redirect & click increment`);
  if (!redirectOk) failures++;

  console.log(`\n${failures === 0 ? "ALL CHECKS PASSED" : `${failures} FAILURES`}`);
  await db.$disconnect();
  process.exit(failures === 0 ? 0 : 1);
}

main().catch(async (error) => {
  console.error(error);
  await db.$disconnect();
  process.exit(1);
});
