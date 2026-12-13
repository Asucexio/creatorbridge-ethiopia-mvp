import Link from "next/link";
import { ArrowLeft, Save } from "lucide-react";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { Card, PageHeader } from "@/components/ui";
import { updateCreatorProfile } from "@/actions/creators";

export const metadata = { title: "Edit creator profile" };

export default async function EditProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const user = await requireRole("CREATOR");
  if (!user.creator) redirect("/dashboard");
  const { error } = await searchParams;

  const profile = await db.creatorProfile.findUnique({
    where: { id: user.creator.id },
    include: { rateCards: { orderBy: { priceCents: "asc" } } },
  });
  if (!profile) redirect("/dashboard");

  const rates = [0, 1, 2].map((index) => profile.rateCards[index]);

  return (
    <div className="mx-auto max-w-4xl">
      <Link href={`/creators/${profile.id}`} className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-ink-400 hover:text-forest-800">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to profile
      </Link>
      <PageHeader
        eyebrow="Creator profile"
        title="Edit your public profile"
        description="Brands see this information in discovery and on your public profile. Keep prices and delivery times current."
      />

      {error ? (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>
      ) : null}

      <form action={updateCreatorProfile} className="space-y-5">
        <Card className="p-5 sm:p-6">
          <h2 className="font-display text-xl text-forest-900">Basics</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="headline" className="label">Headline</label>
              <input id="headline" name="headline" defaultValue={profile.headline} required className="input" />
            </div>
            <div>
              <label htmlFor="niche" className="label">Niche</label>
              <select id="niche" name="niche" defaultValue={profile.niche} className="input">
                {["Food & Lifestyle", "Tech & Gadgets", "Beauty & Fashion", "Health & Fitness", "Travel", "Comedy & Entertainment", "Parenting & Family", "Music & Lifestyle", "Business & Finance", "Home & Decor", "Lifestyle"].map((niche) => (
                  <option key={niche} value={niche}>{niche}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="location" className="label">Location</label>
              <input id="location" name="location" defaultValue={profile.location} className="input" />
            </div>
            <div>
              <label htmlFor="languages" className="label">Languages (comma separated)</label>
              <input id="languages" name="languages" defaultValue={profile.languages} className="input" />
            </div>
            <div>
              <label htmlFor="platforms" className="label">Platforms (comma separated)</label>
              <input
                id="platforms"
                name="platforms"
                defaultValue={JSON.parse(profile.platforms || "[]").join(", ")}
                className="input"
                placeholder="Instagram, TikTok, YouTube"
              />
            </div>
            <div>
              <label htmlFor="followers" className="label">Combined followers</label>
              <input id="followers" name="followers" type="number" min={0} defaultValue={profile.followers} className="input" />
            </div>
            <div>
              <label htmlFor="engagement" className="label">Engagement rate (%)</label>
              <input id="engagement" name="engagement" type="number" step="0.1" min={0} max={100} defaultValue={profile.engagement} className="input" />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="bio" className="label">Bio</label>
              <textarea id="bio" name="bio" rows={5} defaultValue={profile.bio} required className="input resize-y" />
            </div>
          </div>
        </Card>

        <Card className="p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-xl text-forest-900">Rate card</h2>
              <p className="text-xs text-ink-400">Prices in ETB. Leave a row blank to remove that service.</p>
            </div>
            <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-bold text-amber-800">ETB</span>
          </div>
          <div className="mt-4 space-y-4">
            {rates.map((rate, index) => {
              const n = index + 1;
              return (
                <div key={n} className="rounded-xl border border-stone-200 p-4">
                  <p className="mb-3 text-[10px] font-bold uppercase tracking-wide text-ink-400">Service {n}</p>
                  <div className="grid gap-3 sm:grid-cols-[1.2fr_1.8fr_0.7fr_0.5fr]">
                    <div>
                      <label htmlFor={`rateService${n}`} className="label">Service</label>
                      <input id={`rateService${n}`} name={`rateService${n}`} defaultValue={rate?.service ?? ""} className="input" placeholder="Instagram Reel" />
                    </div>
                    <div>
                      <label htmlFor={`rateDescription${n}`} className="label">Description</label>
                      <input id={`rateDescription${n}`} name={`rateDescription${n}`} defaultValue={rate?.description ?? ""} className="input" placeholder="What is included" />
                    </div>
                    <div>
                      <label htmlFor={`ratePrice${n}`} className="label">Price (ETB)</label>
                      <input id={`ratePrice${n}`} name={`ratePrice${n}`} inputMode="numeric" defaultValue={rate ? String(rate.priceCents / 100) : ""} className="input" placeholder="25000" />
                    </div>
                    <div>
                      <label htmlFor={`rateDays${n}`} className="label">Days</label>
                      <input id={`rateDays${n}`} name={`rateDays${n}`} type="number" min={1} defaultValue={rate?.deliveryDays ?? 3} className="input" />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        <div className="flex items-center justify-end gap-2">
          <Link href={`/creators/${profile.id}`} className="btn-outline">Cancel</Link>
          <button type="submit" className="btn-primary"><Save className="h-4 w-4" /> Save profile</button>
        </div>
      </form>
    </div>
  );
}
