import Link from "next/link";
import { ArrowRight, Bell, CheckCheck } from "lucide-react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatDateTime } from "@/lib/money";
import { Card, EmptyState, PageHeader } from "@/components/ui";
import { markNotificationsRead } from "@/actions/notifications";

export const metadata = { title: "Notifications" };

export default async function NotificationsPage() {
  const user = await requireUser();
  const notifications = await db.notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  const unread = notifications.filter((item) => !item.read).length;

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        eyebrow="Notifications"
        title={unread > 0 ? `${unread} unread update${unread === 1 ? "" : "s"}` : "You're all caught up"}
        description="Booking activity, deliverable reviews, payment status changes and verification updates."
        actions={
          unread > 0 ? (
            <form action={markNotificationsRead}>
              <button type="submit" className="btn-outline"><CheckCheck className="h-4 w-4" /> Mark all read</button>
            </form>
          ) : null
        }
      />

      <Card className="overflow-hidden">
        {notifications.length === 0 ? (
          <div className="p-5">
            <EmptyState icon={<Bell className="h-5 w-5" />} title="No notifications yet" description="New activity in your workspace will show up here." />
          </div>
        ) : (
          <div className="divide-y divide-stone-100">
            {notifications.map((item) => (
              <div key={item.id} className={`flex items-start gap-3 px-5 py-4 ${item.read ? "" : "bg-forest-50/30"}`}>
                <span className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg ${item.read ? "bg-stone-100 text-ink-400" : "bg-forest-100 text-forest-700"}`}>
                  <Bell className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-ink-800">{item.title}</p>
                    {!item.read ? <span className="h-1.5 w-1.5 rounded-full bg-amber-500" /> : null}
                  </div>
                  <p className="mt-0.5 text-xs leading-relaxed text-ink-500">{item.body}</p>
                  <p className="mt-1 text-[10px] text-ink-400">{formatDateTime(item.createdAt)}</p>
                </div>
                {item.href ? (
                  <Link href={item.href} className="btn-ghost btn-sm shrink-0">
                    Open <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
