import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  CalendarClock,
  CheckCircle2,
  CircleDollarSign,
  ClipboardCheck,
  ExternalLink,
  Link2,
  MessageSquare,
  QrCode,
  Send,
  ShieldCheck,
  Ticket,
  Wallet,
} from "lucide-react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatDate, formatDateTime, formatETB } from "@/lib/money";
import { BOOKING_STATUS, DELIVERABLE_STATUS, PAYMENT_STATUS, labelOf } from "@/lib/status";
import { Avatar, Badge, Card, EmptyState, InfoNote, PageHeader, StatCard } from "@/components/ui";
import { CopyButton } from "@/components/copy-button";
import {
  addPayment,
  respondBooking,
  reviewDeliverable,
  sendMessage,
  submitDeliverable,
  updatePaymentStatus,
} from "@/actions/bookings";

export const metadata = { title: "Booking" };

export default async function BookingDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { id } = await params;
  const { error } = await searchParams;
  const user = await requireUser();

  const booking = await db.booking.findUnique({
    where: { id },
    include: {
      campaign: { include: { organization: true } },
      creator: { include: { user: true } },
      deliverables: { orderBy: { dueDate: "asc" } },
      payments: { orderBy: { createdAt: "asc" } },
      messages: { include: { sender: true }, orderBy: { createdAt: "asc" } },
      coupon: true,
      trackingLink: true,
    },
  });
  if (!booking) notFound();

  const isCreator = user.role === "CREATOR" && booking.creator.userId === user.id;
  const isBrand = user.role === "BRAND" && booking.campaign.orgId === user.organizationId;
  const isAdmin = user.role === "ADMIN";
  if (!isCreator && !isBrand && !isAdmin) notFound();

  const status = labelOf(BOOKING_STATUS, booking.status);
  const approved = booking.deliverables.filter((item) => item.status === "APPROVED").length;
  const confirmedPayments = booking.payments.filter((item) => item.status === "CONFIRMED");
  const paidTotal = confirmedPayments.reduce((sum, item) => sum + item.amountCents, 0);
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const canSubmitWork = isCreator && ["ACCEPTED", "COMPLETED"].includes(booking.status);
  const allApproved = booking.deliverables.length > 0 && approved === booking.deliverables.length;

  return (
    <div>
      <Link href="/bookings" className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-ink-400 hover:text-forest-800">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to bookings
      </Link>

      {error ? (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>
      ) : null}

      <PageHeader
        eyebrow={booking.campaign.organization.name}
        title={booking.creator.user.name}
        description={`${booking.campaign.name} · ${booking.scope}`}
        actions={
          <>
            <Badge tone={status.tone}>{status.label}</Badge>
            <Link href={`/campaigns/${booking.campaignId}`} className="btn-outline btn-sm">
              Campaign <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Agreed rate" value={formatETB(booking.rateCents)} sub="Recorded in the agreement" icon={<CircleDollarSign className="h-4 w-4" />} tone="amber" />
        <StatCard label="Deadline" value={formatDate(booking.deadline)} sub={`Created ${formatDate(booking.createdAt)}`} icon={<CalendarClock className="h-4 w-4" />} tone="blue" />
        <StatCard label="Deliverables" value={`${approved}/${booking.deliverables.length}`} sub="Approved by the brand" icon={<ClipboardCheck className="h-4 w-4" />} tone="green" />
        <StatCard label="Confirmed payments" value={formatETB(paidTotal, { compact: true })} sub={`${booking.payments.length} milestone${booking.payments.length === 1 ? "" : "s"} recorded`} icon={<Wallet className="h-4 w-4" />} tone="purple" />
      </div>

      <div className="mt-6 grid gap-5 xl:grid-cols-[1.6fr_1fr]">
        <div className="space-y-5">
          <Card className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-xl text-forest-900">Agreement</h2>
                <p className="text-xs text-ink-400">Scope, terms and usage confirmed in-platform.</p>
              </div>
              <Badge tone={status.tone}>{status.label}</Badge>
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl bg-cream-50 p-3.5 ring-1 ring-stone-100">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-400">Scope</p>
                <p className="mt-1 text-sm font-medium text-ink-800">{booking.scope}</p>
              </div>
              <div className="rounded-xl bg-cream-50 p-3.5 ring-1 ring-stone-100">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-400">Rate</p>
                <p className="mt-1 text-sm font-medium text-ink-800">{formatETB(booking.rateCents)}</p>
              </div>
            </div>
            <div className="mt-4">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-400">Terms</p>
              <p className="mt-1 text-sm leading-relaxed text-ink-600">{booking.terms}</p>
            </div>
          </Card>

          <Card className="overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4">
              <div>
                <h2 className="font-display text-xl text-forest-900">Deliverables</h2>
                <p className="text-xs text-ink-400">Submit work, review it and approve the final version.</p>
              </div>
              <span className="text-[11px] text-ink-400">{approved}/{booking.deliverables.length} approved</span>
            </div>
            <div className="divide-y divide-stone-100">
              {booking.deliverables.length === 0 ? (
                <div className="p-5">
                  <EmptyState title="No deliverables yet" description="Deliverables are created with the booking." />
                </div>
              ) : (
                booking.deliverables.map((deliverable, index) => {
                  const deliverableStatus = labelOf(DELIVERABLE_STATUS, deliverable.status);
                  return (
                    <div key={deliverable.id} className="px-5 py-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex gap-3">
                          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-forest-50 text-[11px] font-bold text-forest-800">
                            {index + 1}
                          </span>
                          <div>
                            <p className="text-sm font-semibold text-ink-800">{deliverable.title}</p>
                            <p className="text-[11px] text-ink-400">Due {formatDate(deliverable.dueDate)}</p>
                          </div>
                        </div>
                        <Badge tone={deliverableStatus.tone}>{deliverableStatus.label}</Badge>
                      </div>

                      {deliverable.contentUrl ? (
                        <a
                          href={deliverable.contentUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-3 inline-flex max-w-full items-center gap-1.5 truncate rounded-lg bg-cream-50 px-2.5 py-1.5 text-[11px] font-medium text-forest-700 ring-1 ring-stone-100 hover:underline"
                        >
                          <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">{deliverable.contentUrl}</span>
                        </a>
                      ) : null}

                      {deliverable.feedback ? (
                        <p className="mt-2 rounded-lg bg-amber-50 px-2.5 py-2 text-[11px] leading-relaxed text-amber-900">
                          <strong className="font-semibold">Feedback:</strong> {deliverable.feedback}
                        </p>
                      ) : null}

                      {canSubmitWork && ["PENDING", "REVISION"].includes(deliverable.status) ? (
                        <form action={submitDeliverable} className="mt-3 flex flex-col gap-2 sm:flex-row">
                          <input type="hidden" name="bookingId" value={booking.id} />
                          <input type="hidden" name="deliverableId" value={deliverable.id} />
                          <input
                            name="contentUrl"
                            required
                            defaultValue={deliverable.contentUrl ?? ""}
                            placeholder="Paste a link to the content (Drive, Instagram, YouTube)"
                            className="input flex-1"
                          />
                          <button type="submit" className="btn-primary btn-sm shrink-0">
                            <Send className="h-3.5 w-3.5" /> Submit
                          </button>
                        </form>
                      ) : null}

                      {isBrand && deliverable.status === "SUBMITTED" ? (
                        <form action={reviewDeliverable} className="mt-3 space-y-2 rounded-xl border border-stone-200 bg-cream-50/60 p-3">
                          <input type="hidden" name="bookingId" value={booking.id} />
                          <input type="hidden" name="deliverableId" value={deliverable.id} />
                          <input name="feedback" placeholder="Optional feedback for the creator" className="input" />
                          <div className="flex gap-2">
                            <button type="submit" name="decision" value="APPROVE" className="btn-primary btn-sm">
                              <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                            </button>
                            <button type="submit" name="decision" value="REVISION" className="btn-outline btn-sm">
                              Request changes
                            </button>
                          </div>
                        </form>
                      ) : null}
                    </div>
                  );
                })
              )}
            </div>
          </Card>

          <Card className="overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4">
              <div>
                <h2 className="font-display text-xl text-forest-900">Messages</h2>
                <p className="text-xs text-ink-400">Kept with the booking for dispute review.</p>
              </div>
              <MessageSquare className="h-4 w-4 text-ink-300" />
            </div>
            <div className="max-h-80 space-y-3 overflow-y-auto px-5 py-4 scrollbar-thin">
              {booking.messages.length === 0 ? (
                <p className="py-6 text-center text-xs text-ink-400">No messages yet. Start the conversation below.</p>
              ) : (
                booking.messages.map((message) => {
                  const own = message.senderId === user.id;
                  return (
                    <div key={message.id} className={`flex ${own ? "justify-end" : "justify-start"}`}>
                      <div className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${own ? "bg-forest-800 text-cream-50" : "bg-cream-100 text-ink-700"}`}>
                        <p className={`mb-0.5 text-[10px] font-semibold ${own ? "text-cream-200/60" : "text-ink-400"}`}>
                          {own ? "You" : message.sender.name} · {formatDateTime(message.createdAt)}
                        </p>
                        {message.body}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
            <form action={sendMessage} className="flex gap-2 border-t border-stone-100 px-5 py-3">
              <input type="hidden" name="bookingId" value={booking.id} />
              <input name="body" required placeholder="Write a message…" className="input flex-1" />
              <button type="submit" className="btn-primary btn-sm shrink-0"><Send className="h-3.5 w-3.5" /> Send</button>
            </form>
          </Card>
        </div>

        <div className="space-y-4">
          <Card className="p-5">
            <div className="flex items-center gap-3">
              <Avatar name={booking.creator.user.name} tone={booking.creator.avatarTone} size="lg" />
              <div className="min-w-0">
                <Link href={`/creators/${booking.creatorId}`} className="flex items-center gap-1.5 font-display text-lg text-forest-900 hover:underline">
                  {booking.creator.user.name}
                  {booking.creator.verified ? <BadgeCheck className="h-4 w-4 text-emerald-600" /> : null}
                </Link>
                <p className="text-xs text-ink-400">{booking.creator.niche} · {booking.creator.location}</p>
              </div>
            </div>
            <div className="mt-4 space-y-2 border-t border-stone-100 pt-3 text-[11px]">
              <div className="flex items-center justify-between"><span className="text-ink-400">Brand</span><span className="font-medium text-ink-700">{booking.campaign.organization.name}</span></div>
              <div className="flex items-center justify-between"><span className="text-ink-400">Campaign</span><Link href={`/campaigns/${booking.campaignId}`} className="font-medium text-forest-700 hover:underline">{booking.campaign.name}</Link></div>
              <div className="flex items-center justify-between"><span className="text-ink-400">Booking created</span><span className="font-medium text-ink-700">{formatDate(booking.createdAt)}</span></div>
            </div>
          </Card>

          {isCreator && booking.status === "PENDING" ? (
            <Card className="p-5">
              <h3 className="font-display text-lg text-forest-900">Respond to this request</h3>
              <p className="mt-1 text-xs text-ink-400">Accept to create tracking assets and start the collaboration.</p>
              <div className="mt-3 flex gap-2">
                <form action={respondBooking} className="flex-1">
                  <input type="hidden" name="bookingId" value={booking.id} />
                  <input type="hidden" name="action" value="ACCEPT" />
                  <button type="submit" className="btn-primary btn-sm w-full"><CheckCircle2 className="h-3.5 w-3.5" /> Accept</button>
                </form>
                <form action={respondBooking} className="flex-1">
                  <input type="hidden" name="bookingId" value={booking.id} />
                  <input type="hidden" name="action" value="DECLINE" />
                  <button type="submit" className="btn-danger btn-sm w-full">Decline</button>
                </form>
              </div>
              <form action={respondBooking} className="mt-3 space-y-2 border-t border-stone-100 pt-3">
                <input type="hidden" name="bookingId" value={booking.id} />
                <input type="hidden" name="action" value="COUNTER" />
                <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-400">Or send a counter offer</p>
                <input name="counterRate" required inputMode="numeric" placeholder="Counter rate (ETB)" className="input" />
                <textarea name="counterNote" rows={2} placeholder="What would you change? (scope, timeline, extras)" className="input resize-none" />
                <button type="submit" className="btn-outline btn-sm w-full">Send counter offer</button>
              </form>
            </Card>
          ) : null}

          {isBrand && booking.status === "COUNTERED" ? (
            <Card className="p-5">
              <h3 className="font-display text-lg text-forest-900">Counter offer</h3>
              <p className="mt-1 text-xs text-ink-400">{booking.counterNote}</p>
              <p className="mt-2 font-display text-2xl text-forest-900">{formatETB(booking.counterRateCents ?? booking.rateCents)}</p>
              <div className="mt-3 flex gap-2">
                <form action={respondBooking} className="flex-1">
                  <input type="hidden" name="bookingId" value={booking.id} />
                  <input type="hidden" name="action" value="ACCEPT_COUNTER" />
                  <button type="submit" className="btn-primary btn-sm w-full">Accept counter</button>
                </form>
                <form action={respondBooking} className="flex-1">
                  <input type="hidden" name="bookingId" value={booking.id} />
                  <input type="hidden" name="action" value="DECLINE_COUNTER" />
                  <button type="submit" className="btn-danger btn-sm w-full">Decline</button>
                </form>
              </div>
            </Card>
          ) : null}

          {isBrand && booking.status === "ACCEPTED" ? (
            <Card className="p-5">
              <h3 className="font-display text-lg text-forest-900">Close the collaboration</h3>
              <p className="mt-1 text-xs text-ink-400">All deliverables must be approved first.</p>
              <form action={respondBooking} className="mt-3">
                <input type="hidden" name="bookingId" value={booking.id} />
                <input type="hidden" name="action" value="COMPLETE" />
                <button type="submit" className="btn-outline btn-sm w-full" disabled={!allApproved}>
                  <CheckCircle2 className="h-3.5 w-3.5" /> Mark booking complete
                </button>
              </form>
            </Card>
          ) : null}

          <Card className="p-5">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg text-forest-900">Payments</h3>
              <Badge tone={paidTotal > 0 ? "green" : "amber"}>{formatETB(paidTotal, { compact: true })} confirmed</Badge>
            </div>
            <div className="mt-3 space-y-3">
              {booking.payments.length === 0 ? (
                <p className="text-xs text-ink-400">No milestones recorded.</p>
              ) : (
                booking.payments.map((payment) => {
                  const paymentStatus = labelOf(PAYMENT_STATUS, payment.status);
                  return (
                    <div key={payment.id} className="rounded-xl border border-stone-100 p-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-semibold text-ink-800">{payment.milestone}</p>
                          <p className="text-[11px] text-ink-400">
                            {formatETB(payment.amountCents)}{payment.reference ? ` · ${payment.reference}` : ""}
                          </p>
                        </div>
                        <Badge tone={paymentStatus.tone}>{paymentStatus.label}</Badge>
                      </div>
                      {isBrand && payment.status !== "CONFIRMED" ? (
                        <form action={updatePaymentStatus} className="mt-2 flex flex-wrap gap-1.5">
                          <input type="hidden" name="bookingId" value={booking.id} />
                          <input type="hidden" name="paymentId" value={payment.id} />
                          <input name="reference" placeholder="Txn reference" defaultValue={payment.reference ?? ""} className="input h-8 flex-1 px-2 py-1 text-[11px]" />
                          <button type="submit" name="status" value="PAID" className="btn-outline btn-sm">Mark paid</button>
                          {payment.status === "PAID" ? (
                            <button type="submit" name="status" value="DISPUTED" className="btn-danger btn-sm">Dispute</button>
                          ) : null}
                        </form>
                      ) : null}
                      {isCreator && payment.status === "PAID" ? (
                        <form action={updatePaymentStatus} className="mt-2 flex gap-1.5">
                          <input type="hidden" name="bookingId" value={booking.id} />
                          <input type="hidden" name="paymentId" value={payment.id} />
                          <button type="submit" name="status" value="CONFIRMED" className="btn-primary btn-sm">Confirm receipt</button>
                          <button type="submit" name="status" value="DISPUTED" className="btn-danger btn-sm">Dispute</button>
                        </form>
                      ) : null}
                      {isCreator && payment.status === "PENDING" ? (
                        <p className="mt-2 text-[10px] text-ink-400">Awaiting payment from the brand.</p>
                      ) : null}
                    </div>
                  );
                })
              )}
            </div>

            {isBrand ? (
              <form action={addPayment} className="mt-3 space-y-2 border-t border-stone-100 pt-3">
                <input type="hidden" name="bookingId" value={booking.id} />
                <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-400">Add a milestone</p>
                <input name="milestone" required placeholder="Milestone (e.g. Deposit 50%)" className="input" />
                <div className="flex gap-2">
                  <input name="amount" required inputMode="numeric" placeholder="Amount (ETB)" className="input" />
                  <input name="reference" placeholder="Reference" className="input" />
                </div>
                <button type="submit" className="btn-outline btn-sm w-full">Record milestone</button>
              </form>
            ) : null}
          </Card>

          {booking.trackingLink && booking.coupon ? (
            <Card className="p-5">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg text-forest-900">Tracking assets</h3>
                <Badge tone="blue">{booking.trackingLink.clicks} clicks</Badge>
              </div>
              <div className="mt-3 space-y-3">
                <div>
                  <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-ink-400">Referral link</p>
                  <div className="flex gap-1.5">
                    <div className="flex min-w-0 flex-1 items-center gap-1.5 rounded-lg bg-cream-50 px-2.5 py-2 ring-1 ring-stone-100">
                      <Link2 className="h-3.5 w-3.5 shrink-0 text-ink-300" />
                      <span className="truncate font-mono text-[10px] text-ink-600">{baseUrl}/r/{booking.trackingLink.code}</span>
                    </div>
                    <CopyButton value={`${baseUrl}/r/${booking.trackingLink.code}`} label="Copy" />
                  </div>
                </div>
                <div>
                  <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-ink-400">Coupon code</p>
                  <div className="flex items-center gap-1.5">
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-100 px-2.5 py-1.5 font-mono text-xs font-bold text-amber-800">
                      <Ticket className="h-3.5 w-3.5" /> {booking.coupon.code}
                    </span>
                    <CopyButton value={booking.coupon.code} label="Copy" />
                    <span className="ml-auto inline-flex items-center gap-1 text-[10px] text-ink-400">
                      <QrCode className="h-3.5 w-3.5" /> QR ready
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-3 rounded-xl border border-stone-100 p-2.5">
                  <img
                    src={`/api/qr/${booking.trackingLink.code}`}
                    alt="Campaign QR code"
                    className="h-16 w-16 rounded border border-stone-200 bg-white p-0.5"
                  />
                  <p className="text-[10px] leading-relaxed text-ink-400">
                    Print or share this QR code. Scans are recorded as clicks and can be attributed to this collaboration.
                  </p>
                </div>
              </div>
              <div className="mt-3">
                <InfoNote>Attribution rule v1.0 · coupon first, then last click within 30 days. Attributed sales, not proven causation.</InfoNote>
              </div>
            </Card>
          ) : (
            <Card className="p-5">
              <h3 className="font-display text-lg text-forest-900">Tracking assets</h3>
              <p className="mt-1 text-xs text-ink-400">
                A referral link, coupon and QR code are generated automatically when the booking is accepted.
              </p>
              <div className="mt-3 inline-flex items-center gap-1.5 text-[11px] text-ink-400">
                <ShieldCheck className="h-3.5 w-3.5" /> Rule v1.0
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
