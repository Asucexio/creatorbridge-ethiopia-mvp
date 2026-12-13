import Link from "next/link";
import { ArrowRight, CheckCircle2, ClipboardCheck, Clock, MessageSquareWarning } from "lucide-react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatDate, formatETB } from "@/lib/money";
import { DELIVERABLE_STATUS, labelOf } from "@/lib/status";
import { Avatar, Badge, Card, EmptyState, PageHeader, StatCard } from "@/components/ui";

export const metadata = { title: "Deliverables" };

const TABS = [
  { key: "all", label: "All" },
  { key: "PENDING", label: "Pending" },
  { key: "SUBMITTED", label: "In review" },
  { key: "REVISION", label: "Revision" },
  { key: "APPROVED", label: "Approved" },
];

export default async function DeliverablesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const user = await requireUser();
  const { status } = await searchParams;
  const filter = status && status !== "all" ? status : null;

  const where =
    user.role === "CREATOR"
      ? { booking: { creator: { userId: user.id } } }
      : user.role === "BRAND"
        ? { booking: { campaign: { orgId: user.organizationId! } } }
        : {};

  const deliverables = await db.deliverable.findMany({
    where,
    include: {
      booking: {
        include: {
          campaign: { include: { organization: true } },
          creator: { include: { user: true } },
        },
      },
    },
    orderBy: [{ dueDate: "asc" }],
  });

  const filtered = filter ? deliverables.filter((item) => item.status === filter) : deliverables;
  const pending = deliverables.filter((item) => item.status === "PENDING").length;
  const inReview = deliverables.filter((item) => item.status === "SUBMITTED").length;
  const revisions = deliverables.filter((item) => item.status === "REVISION").length;
  const approved = deliverables.filter((item) => item.status === "APPROVED").length;

  return (
    <div>
      <PageHeader
        eyebrow="Delivery tracking"
        title="Deliverables"
        description="Every piece of agreed content with its deadline and status, from pending to approved."
        actions={
          user.role === "BRAND" ? (
            <Link href="/bookings" className="btn-outline">View bookings</Link>
          ) : null
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Pending" value={pending} sub="Not submitted yet" icon={<Clock className="h-4 w-4" />} tone="amber" />
        <StatCard label="In review" value={inReview} sub={user.role === "CREATOR" ? "Waiting for brand review" : "Waiting for your review"} icon={<ClipboardCheck className="h-4 w-4" />} tone="blue" />
        <StatCard label="Revisions" value={revisions} sub="Changes requested" icon={<MessageSquareWarning className="h-4 w-4" />} tone="red" />
        <StatCard label="Approved" value={approved} sub="Ready for payment release" icon={<CheckCircle2 className="h-4 w-4" />} tone="green" />
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        {TABS.map((tab) => (
          <Link
            key={tab.key}
            href={tab.key === "all" ? "/deliverables" : `/deliverables?status=${tab.key}`}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
              (tab.key === "all" && !filter) || tab.key === filter
                ? "bg-forest-800 text-cream-50"
                : "border border-stone-200 bg-white text-ink-500 hover:border-forest-300"
            }`}
          >
            {tab.label}
          </Link>
        ))}
      </div>

      <Card className="mt-4 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={<ClipboardCheck className="h-5 w-5" />}
              title="No deliverables in this view"
              description="Deliverables are created with bookings and appear here with their deadlines."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px]">
              <thead className="table-head">
                <tr>
                  <th className="px-5 py-3">Deliverable</th>
                  <th className="px-4 py-3">{user.role === "CREATOR" ? "Brand" : "Creator"}</th>
                  <th className="px-4 py-3">Campaign</th>
                  <th className="px-4 py-3">Due</th>
                  <th className="px-4 py-3">Rate</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => {
                  const itemStatus = labelOf(DELIVERABLE_STATUS, item.status);
                  return (
                    <tr key={item.id} className="transition hover:bg-cream-50/70">
                      <td className="table-cell">
                        <Link href={`/bookings/${item.bookingId}`} className="font-semibold text-ink-800 hover:text-forest-700">
                          {item.title}
                        </Link>
                        {item.feedback ? <p className="mt-0.5 max-w-[240px] truncate text-[11px] text-ink-400">{item.feedback}</p> : null}
                      </td>
                      <td className="table-cell">
                        <div className="flex items-center gap-2">
                          {user.role !== "CREATOR" ? (
                            <>
                              <Avatar name={item.booking.creator.user.name} tone={item.booking.creator.avatarTone} size="xs" />
                              <span className="text-xs text-ink-600">{item.booking.creator.user.name}</span>
                            </>
                          ) : (
                            <span className="text-xs text-ink-600">{item.booking.campaign.organization.name}</span>
                          )}
                        </div>
                      </td>
                      <td className="table-cell text-xs text-ink-500">{item.booking.campaign.name}</td>
                      <td className="table-cell text-[11px] text-ink-500">{formatDate(item.dueDate)}</td>
                      <td className="table-cell text-xs font-medium text-ink-700">{formatETB(item.booking.rateCents, { compact: true })}</td>
                      <td className="table-cell"><Badge tone={itemStatus.tone}>{itemStatus.label}</Badge></td>
                      <td className="table-cell text-right">
                        <Link href={`/bookings/${item.bookingId}`} className="btn-ghost btn-sm">Open <ArrowRight className="h-3.5 w-3.5" /></Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
