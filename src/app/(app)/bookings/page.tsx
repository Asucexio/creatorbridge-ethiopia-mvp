import Link from "next/link";
import { ArrowRight, CalendarClock, CheckCircle2, Clock, Megaphone } from "lucide-react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatDate, formatETB, formatNumber } from "@/lib/money";
import { BOOKING_STATUS, labelOf } from "@/lib/status";
import { Avatar, Badge, Card, EmptyState, PageHeader, Progress, StatCard } from "@/components/ui";

export const metadata = { title: "Bookings" };

const FILTERS = [
  { key: "all", label: "All" },
  { key: "PENDING", label: "Pending" },
  { key: "ACCEPTED", label: "Active" },
  { key: "COUNTERED", label: "Countered" },
  { key: "COMPLETED", label: "Completed" },
  { key: "DECLINED", label: "Declined" },
];

export default async function BookingsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const user = await requireUser();
  const { status } = await searchParams;
  const filter = status && status !== "all" ? status : null;

  const where =
    user.role === "CREATOR"
      ? { creator: { userId: user.id } }
      : user.role === "BRAND"
        ? { campaign: { orgId: user.organizationId! } }
        : {};

  const bookings = await db.booking.findMany({
    where,
    include: {
      campaign: { include: { organization: true } },
      creator: { include: { user: true } },
      deliverables: true,
      payments: true,
      trackingLink: true,
    },
    orderBy: { updatedAt: "desc" },
  });

  const filtered = filter ? bookings.filter((booking) => booking.status === filter) : bookings;
  const active = bookings.filter((booking) => ["ACCEPTED", "PENDING", "COUNTERED"].includes(booking.status)).length;
  const completed = bookings.filter((booking) => booking.status === "COMPLETED").length;
  const totalValue = bookings
    .filter((booking) => ["ACCEPTED", "COMPLETED"].includes(booking.status))
    .reduce((sum, booking) => sum + booking.rateCents, 0);
  const awaiting = bookings.filter((booking) => booking.status === "PENDING").length;

  return (
    <div>
      <PageHeader
        eyebrow={user.role === "CREATOR" ? "Creator studio" : "Collaboration workspace"}
        title="Bookings"
        description={
          user.role === "CREATOR"
            ? "Respond to requests, submit deliverables and track payment status for every collaboration."
            : "Every creator collaboration, from request to approved deliverables and payment milestones."
        }
        actions={
          user.role === "BRAND" ? (
            <Link href="/creators" className="btn-primary">
              <Megaphone className="h-4 w-4" /> Book a creator
            </Link>
          ) : null
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Active" value={active} sub={`${awaiting} awaiting creator response`} icon={<CalendarClock className="h-4 w-4" />} tone="amber" />
        <StatCard label="Completed" value={completed} sub="All deliverables approved" icon={<CheckCircle2 className="h-4 w-4" />} tone="green" />
        <StatCard label="Committed value" value={formatETB(totalValue, { compact: true })} sub="Accepted and completed bookings" icon={<Clock className="h-4 w-4" />} tone="blue" />
        <StatCard label="Deliverables" value={formatNumber(bookings.flatMap((booking) => booking.deliverables).length)} sub="Across all bookings" icon={<Megaphone className="h-4 w-4" />} tone="purple" />
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        {FILTERS.map((item) => (
          <Link
            key={item.key}
            href={item.key === "all" ? "/bookings" : `/bookings?status=${item.key}`}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
              (item.key === "all" && !filter) || item.key === filter
                ? "bg-forest-800 text-cream-50"
                : "border border-stone-200 bg-white text-ink-500 hover:border-forest-300"
            }`}
          >
            {item.label}
          </Link>
        ))}
      </div>

      <Card className="mt-4 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={<CalendarClock className="h-5 w-5" />}
              title="No bookings in this view"
              description={user.role === "CREATOR" ? "New booking requests from brands will appear here." : "Book a creator from discovery to start a collaboration."}
              action={user.role === "BRAND" ? <Link href="/creators" className="btn-primary btn-sm">Discover creators</Link> : undefined}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px]">
              <thead className="table-head">
                <tr>
                  <th className="px-5 py-3">{user.role === "CREATOR" ? "Campaign & brand" : "Creator"}</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Rate</th>
                  <th className="px-4 py-3">Deadline</th>
                  <th className="px-4 py-3">Deliverables</th>
                  <th className="px-4 py-3">Payment</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody>
                {filtered.map((booking) => {
                  const bookingStatus = labelOf(BOOKING_STATUS, booking.status);
                  const approved = booking.deliverables.filter((item) => item.status === "APPROVED").length;
                  const confirmed = booking.payments.filter((item) => item.status === "CONFIRMED");
                  const paidTotal = confirmed.reduce((sum, item) => sum + item.amountCents, 0);
                  return (
                    <tr key={booking.id} className="transition hover:bg-cream-50/70">
                      <td className="table-cell">
                        <Link href={`/bookings/${booking.id}`} className="flex items-center gap-2.5">
                          {user.role === "CREATOR" ? (
                            <span className="grid h-9 w-9 place-items-center rounded-lg bg-forest-50 text-forest-700"><Megaphone className="h-4 w-4" /></span>
                          ) : (
                            <Avatar name={booking.creator.user.name} tone={booking.creator.avatarTone} size="sm" />
                          )}
                          <div>
                            <p className="font-semibold text-ink-800">
                              {user.role === "CREATOR" ? booking.campaign.name : booking.creator.user.name}
                            </p>
                            <p className="text-[11px] text-ink-400">
                              {user.role === "CREATOR" ? booking.campaign.organization.name : booking.campaign.name}
                            </p>
                          </div>
                        </Link>
                      </td>
                      <td className="table-cell"><Badge tone={bookingStatus.tone}>{bookingStatus.label}</Badge></td>
                      <td className="table-cell font-medium text-ink-700">{formatETB(booking.rateCents)}</td>
                      <td className="table-cell text-[11px] text-ink-500">{formatDate(booking.deadline)}</td>
                      <td className="table-cell">
                        <p className="text-[11px] text-ink-500">{approved}/{booking.deliverables.length} approved</p>
                        <div className="mt-1 w-20"><Progress value={booking.deliverables.length > 0 ? (approved / booking.deliverables.length) * 100 : 0} /></div>
                      </td>
                      <td className="table-cell">
                        <p className="text-[11px] font-medium text-ink-700">{formatETB(paidTotal, { compact: true })} confirmed</p>
                        <p className="text-[10px] text-ink-400">{booking.payments.length} milestone{booking.payments.length === 1 ? "" : "s"}</p>
                      </td>
                      <td className="table-cell text-right">
                        <Link href={`/bookings/${booking.id}`} className="btn-ghost btn-sm">Open <ArrowRight className="h-3.5 w-3.5" /></Link>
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
