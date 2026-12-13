import Link from "next/link";
import { BadgeCheck, Clock, ExternalLink, ShieldCheck, XCircle } from "lucide-react";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { formatDate, formatNumber } from "@/lib/money";
import { Avatar, Badge, Card, EmptyState, InfoNote, PageHeader, StatCard } from "@/components/ui";
import { reviewVerification } from "@/actions/creators";
import { VERIFICATION_STATUS, labelOf } from "@/lib/status";

export const metadata = { title: "Verification queue" };

export default async function VerificationPage() {
  await requireRole("ADMIN");

  const [pending, reviewed, verifiedCount, rejectedCount] = await Promise.all([
    db.creatorProfile.findMany({
      where: { verificationStatus: "PENDING" },
      include: { user: true, rateCards: true, portfolio: true },
      orderBy: { verificationSubmittedAt: "asc" },
    }),
    db.creatorProfile.findMany({
      where: { verificationStatus: { in: ["VERIFIED", "REJECTED"] } },
      include: { user: true },
      orderBy: { verificationSubmittedAt: "desc" },
      take: 8,
    }),
    db.creatorProfile.count({ where: { verificationStatus: "VERIFIED" } }),
    db.creatorProfile.count({ where: { verificationStatus: "REJECTED" } }),
  ]);

  return (
    <div>
      <PageHeader
        eyebrow="Trust operations"
        title="Verification queue"
        description="Review identity and audience evidence before granting the verified badge. Decisions are written to the audit log."
        actions={<Link href="/admin/audit" className="btn-outline"><ShieldCheck className="h-4 w-4" /> Audit log</Link>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Pending" value={pending.length} sub="Awaiting review" icon={<Clock className="h-4 w-4" />} tone="amber" />
        <StatCard label="Verified creators" value={verifiedCount} sub="Public verified badge" icon={<BadgeCheck className="h-4 w-4" />} tone="green" />
        <StatCard label="Rejected" value={rejectedCount} sub="Can re-submit after changes" icon={<XCircle className="h-4 w-4" />} tone="red" />
        <StatCard label="Total profiles" value={verifiedCount + rejectedCount + pending.length} sub="Across the platform" icon={<ShieldCheck className="h-4 w-4" />} tone="blue" />
      </div>

      <div className="mt-6 space-y-4">
        {pending.length === 0 ? (
          <EmptyState icon={<BadgeCheck className="h-5 w-5" />} title="Queue is clear" description="There are no verification requests waiting for review." />
        ) : (
          pending.map((profile) => (
            <Card key={profile.id} className="p-5">
              <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                <div className="flex items-start gap-3">
                  <Avatar name={profile.user.name} tone={profile.avatarTone} size="lg" />
                  <div>
                    <Link href={`/creators/${profile.id}`} className="font-display text-xl text-forest-900 hover:underline">
                      {profile.user.name}
                    </Link>
                    <p className="text-xs text-ink-500">{profile.niche} · {profile.location} · {formatNumber(profile.followers)} followers</p>
                    <p className="mt-1 text-[11px] text-ink-400">{profile.user.email}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {(JSON.parse(profile.platforms || "[]") as string[]).map((platform) => (
                        <span key={platform} className="rounded bg-cream-100 px-1.5 py-0.5 text-[10px] text-ink-600">{platform}</span>
                      ))}
                      {profile.rateCards.slice(0, 2).map((rate) => (
                        <span key={rate.id} className="rounded bg-forest-50 px-1.5 py-0.5 text-[10px] text-forest-700">
                          {rate.service} · ETB {(rate.priceCents / 100).toLocaleString()}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="text-[11px] text-ink-400">
                  Submitted {profile.verificationSubmittedAt ? formatDate(profile.verificationSubmittedAt) : "—"}
                </div>
              </div>

              <p className="mt-4 rounded-xl bg-cream-50 p-3 text-xs leading-relaxed text-ink-600 ring-1 ring-stone-100">
                {profile.verificationNote ?? "No note provided."}
              </p>

              {profile.portfolio.length > 0 ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  {profile.portfolio.map((item) => (
                    <a key={item.id} href={item.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-forest-700 hover:underline">
                      <ExternalLink className="h-3 w-3" /> {item.title}
                    </a>
                  ))}
                </div>
              ) : null}

              <form action={reviewVerification} className="mt-4 flex flex-col gap-2 border-t border-stone-100 pt-4 sm:flex-row sm:items-center">
                <input type="hidden" name="creatorId" value={profile.id} />
                <input name="note" placeholder="Review note (visible to the creator)" className="input flex-1" />
                <div className="flex gap-2">
                  <button type="submit" name="decision" value="APPROVE" className="btn-primary btn-sm">
                    <BadgeCheck className="h-3.5 w-3.5" /> Approve
                  </button>
                  <button type="submit" name="decision" value="REJECT" className="btn-danger btn-sm">
                    <XCircle className="h-3.5 w-3.5" /> Reject
                  </button>
                </div>
              </form>
            </Card>
          ))
        )}
      </div>

      <Card className="mt-6 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4">
          <p className="font-display text-xl text-forest-900">Recently reviewed</p>
          <span className="text-[11px] text-ink-400">Latest decisions</span>
        </div>
        {reviewed.length === 0 ? (
          <div className="p-5"><EmptyState title="No decisions yet" description="Reviewed profiles will be listed here." /></div>
        ) : (
          <div className="divide-y divide-stone-100">
            {reviewed.map((profile) => {
              const status = labelOf(VERIFICATION_STATUS, profile.verificationStatus);
              return (
                <div key={profile.id} className="flex items-center gap-3 px-5 py-3">
                  <Avatar name={profile.user.name} tone={profile.avatarTone} size="xs" />
                  <div className="min-w-0 flex-1">
                    <Link href={`/creators/${profile.id}`} className="text-xs font-semibold text-ink-800 hover:underline">{profile.user.name}</Link>
                    <p className="truncate text-[11px] text-ink-400">{profile.verificationNote ?? "—"}</p>
                  </div>
                  <Badge tone={status.tone}>{status.label}</Badge>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <div className="mt-5">
        <InfoNote>
          Verification is a trust signal, not a guarantee. Keep the evidence note specific so disputes and later audits
          have context.
        </InfoNote>
      </div>
    </div>
  );
}
