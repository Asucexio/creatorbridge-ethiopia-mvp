import Link from "next/link";
import { ArrowLeft, ArrowRight, CalendarDays, Lightbulb, Target } from "lucide-react";
import { Card, InfoNote, PageHeader } from "@/components/ui";
import { createCampaign } from "@/actions/campaigns";

export const metadata = { title: "New campaign" };

export default async function NewCampaignPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const today = new Date().toISOString().slice(0, 10);
  const inThirty = new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10);

  return (
    <div className="mx-auto max-w-4xl">
      <Link href="/campaigns" className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-ink-400 hover:text-forest-800">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to campaigns
      </Link>
      <PageHeader
        eyebrow="New campaign"
        title="Brief your next collaboration"
        description="Set the goal, budget and dates first. You can invite creators from discovery once the campaign exists."
      />

      {error ? (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        <Card className="p-5 sm:p-6">
          <form action={createCampaign} className="space-y-4">
            <div>
              <label htmlFor="name" className="label">Campaign name</label>
              <input id="name" name="name" required className="input" placeholder="Holiday Juice Launch" />
            </div>
            <div>
              <label htmlFor="goal" className="label">Goal</label>
              <input id="goal" name="goal" required className="input" placeholder="Launch the new juice line and drive trial" />
            </div>
            <div>
              <label htmlFor="brief" className="label">Creative brief</label>
              <textarea
                id="brief"
                name="brief"
                rows={7}
                required
                className="input resize-y"
                placeholder="Describe the content, key messages, mandatory mentions, usage rights and anything creators must avoid."
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="budget" className="label">Budget (ETB)</label>
                <input id="budget" name="budget" inputMode="numeric" required className="input" placeholder="300000" />
              </div>
              <div>
                <label htmlFor="startDate" className="label">Start date</label>
                <input id="startDate" name="startDate" type="date" required defaultValue={today} className="input" />
              </div>
              <div>
                <label htmlFor="endDate" className="label">End date</label>
                <input id="endDate" name="endDate" type="date" required defaultValue={inThirty} className="input" />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <Link href="/campaigns" className="btn-outline">Cancel</Link>
              <button type="submit" className="btn-primary">
                Create campaign <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </form>
        </Card>

        <div className="space-y-4">
          <Card className="p-5">
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 text-amber-600" />
              <p className="font-display text-lg text-forest-900">A good brief</p>
            </div>
            <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-ink-500">
              <li>One clear business goal, not a list of wishes.</li>
              <li>Exact deliverables, deadlines and usage rights.</li>
              <li>Mandatory mentions: tracking link, coupon, hashtags.</li>
              <li>What to avoid — health claims, competitor mentions, filters.</li>
            </ul>
          </Card>
          <Card className="p-5">
            <div className="flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-forest-600" />
              <p className="font-display text-lg text-forest-900">What happens next</p>
            </div>
            <ol className="mt-3 space-y-2 text-xs text-ink-500">
              <li><strong className="text-ink-700">1.</strong> Discover and shortlist creators.</li>
              <li><strong className="text-ink-700">2.</strong> Send bookings with scope and rate.</li>
              <li><strong className="text-ink-700">3.</strong> Track deliverables and approvals.</li>
              <li><strong className="text-ink-700">4.</strong> Import orders and read attribution.</li>
            </ol>
          </Card>
          <InfoNote>
            Tracking links, coupons and QR codes are created automatically when a creator accepts a booking.
          </InfoNote>
          <div className="flex items-start gap-2 rounded-xl bg-forest-900 p-4 text-cream-100/80">
            <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <p className="text-[11px] leading-relaxed">
              Keep budget separate from committed spend. The campaign page shows both, so you can see what is still
              available to book.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
