import Link from "next/link";
import { ArrowRight, BadgeCheck, Filter, MapPin, Search, SlidersHorizontal, Sparkles, Star, Users } from "lucide-react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatETB, formatNumber } from "@/lib/money";
import { followerLabel, languagesOf, platformsOf, startingRate } from "@/lib/creators";
import { Avatar, Badge, Card, EmptyState, PageHeader } from "@/components/ui";
import { toggleShortlist } from "@/actions/creators";

export const metadata = { title: "Discover creators" };

const PAGE_SIZE = 9;

export default async function CreatorsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const q = String(params.q ?? "").trim().toLowerCase();
  const niche = String(params.niche ?? "");
  const platform = String(params.platform ?? "");
  const language = String(params.language ?? "");
  const location = String(params.location ?? "");
  const maxPrice = Number(params.maxPrice ?? "");
  const sort = String(params.sort ?? "rating");
  const page = Math.max(1, Number(params.page ?? 1) || 1);

  const profiles = await db.creatorProfile.findMany({
    include: { user: true, rateCards: true },
  });

  const niches = [...new Set(profiles.map((p) => p.niche))].sort();
  const platforms = [...new Set(profiles.flatMap((p) => platformsOf(p.platforms)))].sort();
  const languages = [...new Set(profiles.flatMap((p) => languagesOf(p.languages)))].sort();
  const locations = [...new Set(profiles.map((p) => p.location))].sort();

  const shortlisted = new Set<string>();
  if (user.role === "BRAND" && user.organizationId) {
    const rows = await db.shortlist.findMany({ where: { orgId: user.organizationId } });
    rows.forEach((row) => shortlisted.add(row.creatorId));
  }

  let filtered = profiles.filter((profile) => {
    if (profile.verificationStatus === "REJECTED") return false;
    if (q) {
      const haystack = `${profile.user.name} ${profile.headline} ${profile.niche} ${profile.bio} ${profile.location}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    if (niche && profile.niche !== niche) return false;
    if (platform && !platformsOf(profile.platforms).includes(platform)) return false;
    if (language && !languagesOf(profile.languages).includes(language)) return false;
    if (location && profile.location !== location) return false;
    if (maxPrice > 0) {
      const rate = startingRate(profile.rateCards);
      if (rate === null || rate > maxPrice * 100) return false;
    }
    return true;
  });

  filtered = filtered.sort((a, b) => {
    if (sort === "price_low") {
      return (startingRate(a.rateCards) ?? Infinity) - (startingRate(b.rateCards) ?? Infinity);
    }
    if (sort === "followers") return b.followers - a.followers;
    if (sort === "price_high") {
      return (startingRate(b.rateCards) ?? 0) - (startingRate(a.rateCards) ?? 0);
    }
    return b.ratingAvg - a.ratingAvg || b.ratingCount - a.ratingCount;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const visible = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const queryForPage = (nextPage: number) => {
    const sp = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (key !== "page" && typeof value === "string" && value) sp.set(key, value);
    });
    sp.set("page", String(nextPage));
    return `/creators?${sp.toString()}`;
  };

  return (
    <div>
      <PageHeader
        eyebrow="Creator discovery"
        title="Find the right creator for the brief"
        description="Compare verified creators by niche, platform, language, location and published ETB rate cards."
        actions={
          user.role === "BRAND" ? (
            <Link href="/shortlists" className="btn-outline">
              <Star className="h-4 w-4" /> Shortlists
            </Link>
          ) : null
        }
      />

      <Card className="mb-6 p-4">
        <form className="grid gap-3 lg:grid-cols-[1.6fr_repeat(4,1fr)_auto]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-300" />
            <input
              name="q"
              defaultValue={q}
              placeholder="Search name, niche or keyword"
              className="input pl-9"
            />
          </div>
          <select name="niche" defaultValue={niche} className="input">
            <option value="">All niches</option>
            {niches.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
          <select name="platform" defaultValue={platform} className="input">
            <option value="">All platforms</option>
            {platforms.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
          <select name="location" defaultValue={location} className="input">
            <option value="">All locations</option>
            {locations.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
          <select name="language" defaultValue={language} className="input">
            <option value="">Any language</option>
            {languages.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
          <div className="flex gap-2">
            <input
              name="maxPrice"
              defaultValue={params.maxPrice ?? ""}
              placeholder="Max ETB"
              inputMode="numeric"
              className="input w-28"
            />
            <select name="sort" defaultValue={sort} className="input w-36" aria-label="Sort">
              <option value="rating">Top rated</option>
              <option value="followers">Most followers</option>
              <option value="price_low">Lowest price</option>
              <option value="price_high">Highest price</option>
            </select>
            <button type="submit" className="btn-primary shrink-0 px-3" title="Apply filters">
              <Filter className="h-4 w-4" />
            </button>
          </div>
        </form>
        <div className="mt-3 flex items-center justify-between text-[11px] text-ink-400">
          <span>
            <strong className="text-ink-700">{filtered.length}</strong> creator{filtered.length === 1 ? "" : "s"} match
          </span>
          <Link href="/creators" className="font-semibold text-forest-700 hover:underline">Reset filters</Link>
        </div>
      </Card>

      {visible.length === 0 ? (
        <EmptyState
          icon={<Users className="h-5 w-5" />}
          title="No creators match those filters"
          description="Try widening the price range or removing a platform filter."
          action={<Link href="/creators" className="btn-outline btn-sm">Clear filters</Link>}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visible.map((profile) => {
            const rate = startingRate(profile.rateCards);
            const isShortlisted = shortlisted.has(profile.id);
            return (
              <Card key={profile.id} className="group flex flex-col p-5 transition hover:-translate-y-0.5 hover:border-forest-200">
                <div className="flex items-start gap-3">
                  <Avatar name={profile.user.name} tone={profile.avatarTone} size="lg" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <Link href={`/creators/${profile.id}`} className="truncate font-display text-lg text-forest-900 hover:underline">
                        {profile.user.name}
                      </Link>
                      {profile.verified ? <BadgeCheck className="h-4 w-4 shrink-0 text-emerald-600" /> : null}
                    </div>
                    <p className="mt-0.5 text-[11px] font-semibold uppercase tracking-wide text-amber-600">{profile.niche}</p>
                    <p className="mt-1 flex items-center gap-1 text-[11px] text-ink-400">
                      <MapPin className="h-3 w-3" /> {profile.location}
                    </p>
                  </div>
                  {user.role === "BRAND" ? (
                    <form action={toggleShortlist}>
                      <input type="hidden" name="creatorId" value={profile.id} />
                      <button
                        type="submit"
                        title={isShortlisted ? "Remove from shortlist" : "Add to shortlist"}
                        className={`grid h-8 w-8 place-items-center rounded-lg border transition ${
                          isShortlisted
                            ? "border-amber-300 bg-amber-100 text-amber-700"
                            : "border-stone-200 text-ink-300 hover:border-amber-300 hover:text-amber-600"
                        }`}
                      >
                        <Star className={`h-4 w-4 ${isShortlisted ? "fill-current" : ""}`} />
                      </button>
                    </form>
                  ) : null}
                </div>

                <p className="mt-3 line-clamp-2 min-h-[2.4rem] text-xs leading-relaxed text-ink-500">{profile.headline}</p>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {platformsOf(profile.platforms).map((item) => (
                    <span key={item} className="rounded-md bg-cream-100 px-2 py-0.5 text-[10px] font-medium text-ink-600">{item}</span>
                  ))}
                  {languagesOf(profile.languages).slice(0, 2).map((item) => (
                    <span key={item} className="rounded-md bg-forest-50 px-2 py-0.5 text-[10px] font-medium text-forest-700">{item}</span>
                  ))}
                </div>

                <div className="mt-4 flex items-center gap-3 border-t border-stone-100 pt-3 text-[11px]">
                  <span className="inline-flex items-center gap-1 text-ink-600">
                    <Users className="h-3.5 w-3.5 text-ink-300" /> {followerLabel(profile.followers)}
                  </span>
                  <span className="inline-flex items-center gap-1 text-ink-600">
                    <Sparkles className="h-3.5 w-3.5 text-ink-300" /> {profile.engagement.toFixed(1)}%
                  </span>
                  <span className="inline-flex items-center gap-1 text-ink-600">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> {profile.ratingAvg.toFixed(1)}
                  </span>
                </div>

                <div className="mt-3 flex items-end justify-between">
                  <div>
                    <p className="text-[10px] uppercase tracking-wide text-ink-400">From</p>
                    <p className="font-display text-lg text-forest-900">{rate !== null ? formatETB(rate) : "On request"}</p>
                  </div>
                  <Link href={`/creators/${profile.id}`} className="btn-outline btn-sm">
                    View profile <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {totalPages > 1 ? (
        <div className="mt-6 flex items-center justify-center gap-2">
          {Array.from({ length: totalPages }, (_, index) => index + 1).map((pageNumber) => (
            <Link
              key={pageNumber}
              href={queryForPage(pageNumber)}
              className={`grid h-8 w-8 place-items-center rounded-lg text-xs font-semibold ${
                pageNumber === currentPage ? "bg-forest-800 text-cream-50" : "border border-stone-200 bg-white text-ink-600 hover:border-forest-300"
              }`}
            >
              {pageNumber}
            </Link>
          ))}
        </div>
      ) : null}

      <p className="mt-6 flex items-center justify-center gap-2 text-[11px] text-ink-400">
        <SlidersHorizontal className="h-3.5 w-3.5" />
        Verified creators are ranked higher in discovery. Verification is reviewed by the platform team.
      </p>
    </div>
  );
}
