export type Tone = "green" | "amber" | "blue" | "red" | "gray" | "purple";

export const toneClasses: Record<Tone, string> = {
  green: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  amber: "bg-amber-100/70 text-amber-800 ring-amber-700/20",
  blue: "bg-sky-50 text-sky-700 ring-sky-600/20",
  red: "bg-rose-50 text-rose-700 ring-rose-600/20",
  gray: "bg-stone-100 text-stone-600 ring-stone-500/20",
  purple: "bg-violet-50 text-violet-700 ring-violet-600/20",
};

export const BOOKING_STATUS: Record<string, { label: string; tone: Tone }> = {
  PENDING: { label: "Awaiting creator", tone: "amber" },
  ACCEPTED: { label: "Accepted", tone: "green" },
  COUNTERED: { label: "Counter offer", tone: "purple" },
  DECLINED: { label: "Declined", tone: "red" },
  COMPLETED: { label: "Completed", tone: "gray" },
};

export const DELIVERABLE_STATUS: Record<string, { label: string; tone: Tone }> = {
  PENDING: { label: "Pending", tone: "amber" },
  SUBMITTED: { label: "In review", tone: "blue" },
  REVISION: { label: "Revision requested", tone: "red" },
  APPROVED: { label: "Approved", tone: "green" },
};

export const PAYMENT_STATUS: Record<string, { label: string; tone: Tone }> = {
  PENDING: { label: "Pending", tone: "amber" },
  PAID: { label: "Paid", tone: "blue" },
  CONFIRMED: { label: "Confirmed", tone: "green" },
  DISPUTED: { label: "Disputed", tone: "red" },
};

export const VERIFICATION_STATUS: Record<string, { label: string; tone: Tone }> = {
  UNVERIFIED: { label: "Not verified", tone: "gray" },
  PENDING: { label: "Verification pending", tone: "amber" },
  VERIFIED: { label: "Verified creator", tone: "green" },
  REJECTED: { label: "Verification rejected", tone: "red" },
};

export const CAMPAIGN_STATUS: Record<string, { label: string; tone: Tone }> = {
  DRAFT: { label: "Draft", tone: "gray" },
  ACTIVE: { label: "Active", tone: "green" },
  PAUSED: { label: "Paused", tone: "amber" },
  COMPLETED: { label: "Completed", tone: "gray" },
};

export const ORDER_STATUS: Record<string, { label: string; tone: Tone }> = {
  COMPLETED: { label: "Completed", tone: "green" },
  CANCELLED: { label: "Cancelled", tone: "red" },
  REFUNDED: { label: "Refunded", tone: "amber" },
  PARTIAL_REFUND: { label: "Partial refund", tone: "amber" },
};

export function labelOf(map: Record<string, { label: string; tone: Tone }>, key: string) {
  return map[key] ?? { label: key, tone: "gray" as Tone };
}
