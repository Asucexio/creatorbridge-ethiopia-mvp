import Link from "next/link";
import { ArrowRight, CircleDollarSign, Clock, ShieldCheck, Wallet } from "lucide-react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatDate, formatETB, formatNumber } from "@/lib/money";
import { PAYMENT_STATUS, labelOf } from "@/lib/status";
import { Avatar, Badge, Card, EmptyState, InfoNote, PageHeader, StatCard } from "@/components/ui";

export const metadata = { title: "Payments" };

export default async function PaymentsPage() {
  const user = await requireUser();

  const where =
    user.role === "CREATOR"
      ? { booking: { creator: { userId: user.id } } }
      : user.role === "BRAND"
        ? { booking: { campaign: { orgId: user.organizationId! } } }
        : {};

  const payments = await db.payment.findMany({
    where,
    include: {
      booking: {
        include: {
          campaign: { include: { organization: true } },
          creator: { include: { user: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const total = payments.reduce((sum, payment) => sum + payment.amountCents, 0);
  const confirmed = payments.filter((payment) => payment.status === "CONFIRMED");
  const pending = payments.filter((payment) => payment.status === "PENDING" || payment.status === "PAID");
  const disputed = payments.filter((payment) => payment.status === "DISPUTED");
  const confirmedTotal = confirmed.reduce((sum, payment) => sum + payment.amountCents, 0);
  const pendingTotal = pending.reduce((sum, payment) => sum + payment.amountCents, 0);
  const disputedTotal = disputed.reduce((sum, payment) => sum + payment.amountCents, 0);

  return (
    <div>
      <PageHeader
        eyebrow={user.role === "CREATOR" ? "Earnings" : "Payment coordination"}
        title={user.role === "CREATOR" ? "Earnings & payments" : "Payments"}
        description={
          user.role === "CREATOR"
            ? "Payment milestones for your bookings. Confirm receipt or raise a dispute from the booking."
            : "Record agreed milestones, mark manual transfers and keep an audit-ready payment trail."
        }
        actions={<Link href="/bookings" className="btn-outline">Open bookings</Link>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label={user.role === "CREATOR" ? "Confirmed earnings" : "Confirmed spend"} value={formatETB(confirmedTotal, { compact: true })} sub={`${confirmed.length} confirmed milestones`} icon={<Wallet className="h-4 w-4" />} tone="green" />
        <StatCard label="Awaiting confirmation" value={formatETB(pendingTotal, { compact: true })} sub={`${pending.length} pending or paid`} icon={<Clock className="h-4 w-4" />} tone="amber" />
        <StatCard label="Disputed" value={formatETB(disputedTotal, { compact: true })} sub={`${disputed.length} open dispute${disputed.length === 1 ? "" : "s"}`} icon={<ShieldCheck className="h-4 w-4" />} tone="red" />
        <StatCard label="Recorded total" value={formatETB(total, { compact: true })} sub={`${formatNumber(payments.length)} milestones`} icon={<CircleDollarSign className="h-4 w-4" />} tone="blue" />
      </div>

      <InfoNote>
        <strong className="font-semibold">Manual workflow in this MVP.</strong> Brands mark a transfer as paid with a
        reference; creators confirm receipt or dispute it. Telebirr, CBE and escrow integrations are later phases in the
        project plan.
      </InfoNote>

      <Card className="mt-5 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4">
          <p className="font-display text-xl text-forest-900">Payment milestones</p>
          <span className="text-[11px] text-ink-400">ETB · manual tracking</span>
        </div>
        {payments.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={<Wallet className="h-5 w-5" />}
              title="No payment milestones yet"
              description="Add milestones from a booking once the rate is agreed."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[840px]">
              <thead className="table-head">
                <tr>
                  <th className="px-5 py-3">{user.role === "CREATOR" ? "Campaign & brand" : "Creator"}</th>
                  <th className="px-4 py-3">Milestone</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Reference</th>
                  <th className="px-4 py-3">Recorded</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody>
                {payments.map((payment) => {
                  const paymentStatus = labelOf(PAYMENT_STATUS, payment.status);
                  return (
                    <tr key={payment.id} className="transition hover:bg-cream-50/70">
                      <td className="table-cell">
                        <div className="flex items-center gap-2.5">
                          {user.role !== "CREATOR" ? (
                            <Avatar name={payment.booking.creator.user.name} tone={payment.booking.creator.avatarTone} size="sm" />
                          ) : (
                            <span className="grid h-9 w-9 place-items-center rounded-lg bg-forest-50 text-forest-700"><Wallet className="h-4 w-4" /></span>
                          )}
                          <div>
                            <p className="text-sm font-semibold text-ink-800">
                              {user.role === "CREATOR" ? payment.booking.campaign.name : payment.booking.creator.user.name}
                            </p>
                            <p className="text-[11px] text-ink-400">
                              {user.role === "CREATOR" ? payment.booking.campaign.organization.name : payment.booking.campaign.name}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="table-cell text-xs text-ink-600">{payment.milestone}</td>
                      <td className="table-cell font-semibold text-forest-800">{formatETB(payment.amountCents)}</td>
                      <td className="table-cell"><Badge tone={paymentStatus.tone}>{paymentStatus.label}</Badge></td>
                      <td className="table-cell font-mono text-[11px] text-ink-500">{payment.reference ?? "—"}</td>
                      <td className="table-cell text-[11px] text-ink-500">{formatDate(payment.createdAt)}</td>
                      <td className="table-cell text-right">
                        <Link href={`/bookings/${payment.bookingId}`} className="btn-ghost btn-sm">Manage <ArrowRight className="h-3.5 w-3.5" /></Link>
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
