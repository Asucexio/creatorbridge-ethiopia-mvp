import Link from "next/link";
import { ArrowRight, Star, Users, X } from "lucide-react";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { formatETB } from "@/lib/money";
import { followerLabel, platformsOf, startingRate } from "@/lib/creators";
import { Avatar, Badge, Card, EmptyState, PageHeader } from "@/components/ui";
import { toggleShortlist } from "@/actions/creators";

export const metadata = { title: "Shortlists" };

export default async function ShortlistsPage() {
  const user = await requireRole("BRAND");
  const rows = await db.shortlist.findMany({
    where: { orgId: user.organizationId! },
    include: {
      creator: { include: { user: true, rateCards: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const creators = rows.map((row) => row.creator);

  return (
    <div>
      <PageHeader
        eyebrow="Shortlists"
        title="Your saved creators"
        description="Compare shortlisted creators side by side, then open a profile to send a booking."
        actions={<Link href="/creators" className="btn-outline"><Users className="h-4 w-4" /> Discover more</Link>}
      />

      {creators.length === 0 ? (
        <EmptyState
          icon={<Star className="h-5 w-5" />}
          title="Your shortlist is empty"
          description="Star creators while browsing discovery to save them here for comparison."
          action={<Link href="/creators" className="btn-primary btn-sm">Browse creators</Link>}
        />
      ) : (
        <>
          <Card className="overflow-x-auto">
            <table className="w-full min-w-[760px]">
              <thead className="table-head">
                <tr>
                  <th className="px-5 py-3">Creator</th>
                  <th className="px-4 py-3">Niche</th>
                  <th className="px-4 py-3">Platforms</th>
                  <th className="px-4 py-3">Audience</th>
                  <th className="px-4 py-3">Rating</th>
                  <th className="px-4 py-3">From</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody>
                {creators.map((creator) => {
                  const rate = startingRate(creator.rateCards);
                  return (
                    <tr key={creator.id} className="transition hover:bg-cream-50/70">
                      <td className="table-cell">
                        <Link href={`/creators/${creator.id}`} className="flex items-center gap-2.5">
                          <Avatar name={creator.user.name} tone={creator.avatarTone} size="sm" />
                          <div>
                            <p className="font-semibold text-ink-800">{creator.user.name}</p>
                            <p className="text-[11px] text-ink-400">{creator.location}</p>
                          </div>
                        </Link>
                      </td>
                      <td className="table-cell text-ink-500">{creator.niche}</td>
                      <td className="table-cell">
                        <div className="flex flex-wrap gap-1">
                          {platformsOf(creator.platforms).map((platform) => (
                            <span key={platform} className="rounded bg-cream-100 px-1.5 py-0.5 text-[10px] text-ink-600">{platform}</span>
                          ))}
                        </div>
                      </td>
                      <td className="table-cell text-ink-600">{followerLabel(creator.followers)}</td>
                      <td className="table-cell">
                        <span className="inline-flex items-center gap-1 text-ink-700">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> {creator.ratingAvg.toFixed(1)}
                        </span>
                      </td>
                      <td className="table-cell font-semibold text-forest-800">{rate !== null ? formatETB(rate) : "—"}</td>
                      <td className="table-cell">
                        <div className="flex items-center justify-end gap-1.5">
                          <form action={toggleShortlist}>
                            <input type="hidden" name="creatorId" value={creator.id} />
                            <button type="submit" className="btn-ghost btn-sm px-2" title="Remove from shortlist">
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </form>
                          <Link href={`/creators/${creator.id}`} className="btn-outline btn-sm">
                            Open <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Card>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <Badge tone="amber">{creators.length} saved</Badge>
            <p className="text-[11px] text-ink-400">
              Compare price, audience and rating here. Verification and portfolio details live on each profile.
            </p>
          </div>
        </>
      )}
    </div>
  );
}
