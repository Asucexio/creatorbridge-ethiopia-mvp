import { ScrollText, ShieldCheck } from "lucide-react";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { formatDateTime } from "@/lib/money";
import { Badge, Card, EmptyState, PageHeader, StatCard } from "@/components/ui";

export const metadata = { title: "Audit log" };

export default async function AuditPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  await requireRole("ADMIN");
  const { q } = await searchParams;
  const search = (q ?? "").toLowerCase().trim();

  const logs = await db.auditLog.findMany({
    include: { actor: true },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  const filtered = search
    ? logs.filter((log) =>
        `${log.actorName} ${log.action} ${log.entity} ${log.detail ?? ""}`.toLowerCase().includes(search),
      )
    : logs;

  const today = logs.filter((log) => log.createdAt.toDateString() === new Date().toDateString()).length;
  const payments = logs.filter((log) => log.action.startsWith("PAYMENT")).length;
  const verifications = logs.filter((log) => log.action.includes("VERIF") || log.action.includes("CREATOR_")).length;

  return (
    <div>
      <PageHeader
        eyebrow="Transparency"
        title="Audit log"
        description="Append-only record of verification decisions, payment updates, campaign changes and imports."
        actions={<Badge tone="green">Append-only</Badge>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Events recorded" value={logs.length} sub="Most recent 200 shown" icon={<ScrollText className="h-4 w-4" />} tone="green" />
        <StatCard label="Today" value={today} sub="New events today" icon={<ShieldCheck className="h-4 w-4" />} tone="blue" />
        <StatCard label="Payment events" value={payments} sub="Status and milestone changes" icon={<ScrollText className="h-4 w-4" />} tone="amber" />
        <StatCard label="Verification events" value={verifications} sub="Submissions and decisions" icon={<ShieldCheck className="h-4 w-4" />} tone="purple" />
      </div>

      <form className="mt-5 flex gap-2">
        <input name="q" defaultValue={q ?? ""} placeholder="Search actor, action or detail" className="input max-w-sm" />
        <button type="submit" className="btn-outline">Search</button>
      </form>

      <Card className="mt-4 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-5">
            <EmptyState icon={<ScrollText className="h-5 w-5" />} title="No matching events" description="Try a different search term." />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px]">
              <thead className="table-head">
                <tr>
                  <th className="px-5 py-3">When</th>
                  <th className="px-4 py-3">Actor</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Entity</th>
                  <th className="px-5 py-3">Detail</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((log) => (
                  <tr key={log.id} className="transition hover:bg-cream-50/70">
                    <td className="table-cell whitespace-nowrap text-[11px] text-ink-500">{formatDateTime(log.createdAt)}</td>
                    <td className="table-cell text-xs font-medium text-ink-700">{log.actorName}</td>
                    <td className="table-cell"><Badge tone="gray">{log.action.toLowerCase().replaceAll("_", " ")}</Badge></td>
                    <td className="table-cell text-[11px] text-ink-500">{log.entity}</td>
                    <td className="table-cell max-w-[360px] text-xs text-ink-500">{log.detail ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
