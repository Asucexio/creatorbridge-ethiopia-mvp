import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import AppShell from "@/components/app-shell";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  if (!user) redirect("/login");

  const unreadCount = await db.notification.count({
    where: { userId: user.id, read: false },
  });

  return (
    <AppShell
      user={{
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        organizationName: user.organization?.name ?? null,
        creatorId: user.creator?.id ?? null,
      }}
      unreadCount={unreadCount}
    >
      {children}
    </AppShell>
  );
}
