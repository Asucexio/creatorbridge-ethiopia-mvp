import QRCode from "qrcode";
import { db } from "@/lib/db";

export const runtime = "nodejs";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  const { code } = await params;
  const link = await db.trackingLink.findUnique({ where: { code } });
  if (!link) {
    return new Response("Not found", { status: 404 });
  }

  const base = process.env.NEXT_PUBLIC_APP_URL ?? new URL(request.url).origin;
  const svg = await QRCode.toString(`${base}/r/${code}`, {
    type: "svg",
    margin: 1,
    width: 320,
    color: { dark: "#103A2C", light: "#FFFFFF" },
  });

  return new Response(svg, {
    headers: {
      "Content-Type": "image/svg+xml",
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    },
  });
}
