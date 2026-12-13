import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  const { code } = await params;
  const link = await db.trackingLink.findUnique({ where: { code } });

  if (!link) {
    return NextResponse.redirect(new URL("/?tracking=not-found", request.url));
  }

  try {
    await db.$transaction([
      db.click.create({
        data: {
          linkId: link.id,
          referrer: request.headers.get("referer") ?? "direct",
          userAgent: request.headers.get("user-agent") ?? null,
        },
      }),
      db.trackingLink.update({
        where: { id: link.id },
        data: { clicks: { increment: 1 } },
      }),
    ]);
  } catch {
    // A tracking failure must never block the customer's journey.
  }

  return NextResponse.redirect(new URL(`/track/${code}`, request.url));
}
