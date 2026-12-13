import Link from "next/link";
import { Building2, ShieldCheck, UserRound, Users } from "lucide-react";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { formatDate } from "@/lib/money";
import { Avatar, Badge, Card, PageHeader, StatCard } from "@/components/ui";

export const metadata = { title: "Accounts" };

const ROLE_TONE: Record<string, "green" | "amber" | "purple" | "gray"> = {
  BRAND: "green",
  CREATOR: "amber",
  ADMIN: "purple",
};

export default async function AdminUsersPage() {
  await requireRole("ADMIN");
  const users = await db.user.findMany({
    include: { organization: true, creator: true },
    orderBy: [{ role: "asc" }, { createdAt: "asc" }],
  });

  const brands = users.filter((user) => user.role === "BRAND");
  const creators = users.filter((user) => user.role === "CREATOR");
  const admins = users.filter((user) => user.role === "ADMIN");

  return (
    <div>
      <PageHeader
        eyebrow="Platform administration"
        title="Accounts"
        description="Every brand, creator and admin account, with its organization and creator verification status."
        actions={<Link href="/admin/verification" className="btn-outline"><ShieldCheck className="h-4 w-4" /> Verification queue</Link>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Brand users" value={brands.length} sub="Across all organizations" icon={<Building2 className="h-4 w-4" />} tone="green" />
        <StatCard label="Creators" value={creators.length} sub={`${creators.filter((user) => user.creator?.verified).length} verified`} icon={<UserRound className="h-4 w-4" />} tone="amber" />
        <StatCard label="Admins" value={admins.length} sub="Platform team" icon={<ShieldCheck className="h-4 w-4" />} tone="purple" />
        <StatCard label="Total accounts" value={users.length} sub="All roles" icon={<Users className="h-4 w-4" />} tone="blue" />
      </div>

      <Card className="mt-6 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4">
          <p className="font-display text-xl text-forest-900">All accounts</p>
          <span className="text-[11px] text-ink-400">Newest organizations first</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px]">
            <thead className="table-head">
              <tr>
                <th className="px-5 py-3">User</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Organization</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id} className="transition hover:bg-cream-50/70">
                  <td className="table-cell">
                    <div className="flex items-center gap-2.5">
                      <Avatar name={user.name} tone={user.role === "CREATOR" ? "amber" : user.role === "ADMIN" ? "clay" : "forest"} size="sm" />
                      <div>
                        <p className="font-semibold text-ink-800">{user.name}</p>
                        <p className="text-[11px] text-ink-400">{user.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="table-cell"><Badge tone={ROLE_TONE[user.role] ?? "gray"}>{user.role.toLowerCase()}</Badge></td>
                  <td className="table-cell text-xs text-ink-500">{user.organization?.name ?? "—"}</td>
                  <td className="table-cell">
                    {user.creator ? (
                      <Badge tone={user.creator.verified ? "green" : user.creator.verificationStatus === "PENDING" ? "amber" : "gray"}>
                        {user.creator.verified ? "Verified" : user.creator.verificationStatus === "PENDING" ? "Pending" : "Unverified"}
                      </Badge>
                    ) : (
                      <span className="text-[11px] text-ink-400">—</span>
                    )}
                  </td>
                  <td className="table-cell text-[11px] text-ink-500">{formatDate(user.createdAt)}</td>
                  <td className="table-cell text-right">
                    {user.creator ? (
                      <Link href={`/creators/${user.creator.id}`} className="btn-ghost btn-sm">Profile</Link>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
