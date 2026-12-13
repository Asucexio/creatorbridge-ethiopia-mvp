import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Layers,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { SAMPLE_ORDER_CSV } from "@/lib/attribution/csv";
import { formatDateTime, formatNumber } from "@/lib/money";
import { Avatar, Badge, Card, EmptyState, InfoNote, PageHeader, StatCard } from "@/components/ui";
import { importOrders } from "@/actions/attribution";

export const metadata = { title: "Import orders" };

export default async function ImportOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; batch?: string }>;
}) {
  const user = await requireUser();
  if (user.role === "CREATOR") redirect("/attribution");
  const { error, batch: batchId } = await searchParams;

  const orgs = user.role === "ADMIN" ? await db.organization.findMany({ orderBy: { name: "asc" } }) : [];

  const batch = batchId
    ? await db.importBatch.findUnique({ where: { id: batchId }, include: { organization: true } })
    : null;

  if (batch && user.role === "BRAND" && batch.orgId !== user.organizationId) {
    redirect("/attribution/import");
  }

  const recent = await db.importBatch.findMany({
    where: user.role === "BRAND" ? { orgId: user.organizationId! } : {},
    include: { organization: true },
    orderBy: { createdAt: "desc" },
    take: 6,
  });

  const sampleHref = `data:text/csv;charset=utf-8,${encodeURIComponent(SAMPLE_ORDER_CSV)}`;

  return (
    <div>
      <Link href="/attribution" className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-ink-400 hover:text-forest-800">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to attribution
      </Link>

      <PageHeader
        eyebrow="Attribution pipeline"
        title="Import shop orders"
        description="Upload or paste a CSV of orders. The importer validates rows, skips duplicates and matches each order with the attribution engine."
      />

      {error ? (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>
      ) : null}

      {batch ? (
        <Card className="mb-5 border-emerald-200 bg-emerald-50/30 p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-100 text-emerald-700">
                <CheckCircle2 className="h-5 w-5" />
              </span>
              <div>
                <p className="font-display text-xl text-forest-900">Import complete</p>
                <p className="mt-0.5 text-xs text-ink-500">
                  {batch.filename} · {batch.organization.name} · {formatDateTime(batch.createdAt)}
                </p>
              </div>
            </div>
            <Link href="/analytics" className="btn-primary btn-sm">View analytics</Link>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: "Rows", value: batch.rows },
              { label: "Imported", value: batch.imported },
              { label: "Duplicates skipped", value: batch.skipped },
              { label: "Attributed", value: batch.attributed },
            ].map((item) => (
              <div key={item.label} className="rounded-xl border border-emerald-100 bg-white p-3">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-400">{item.label}</p>
                <p className="mt-1 font-display text-xl text-forest-900">{formatNumber(item.value)}</p>
              </div>
            ))}
          </div>
          {batch.errors ? (
            <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3">
              <p className="text-[10px] font-bold uppercase tracking-wide text-amber-800">Rows that needed attention</p>
              <pre className="mt-1 whitespace-pre-wrap text-[11px] leading-relaxed text-amber-900">{batch.errors}</pre>
            </div>
          ) : null}
        </Card>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        <Card className="p-5 sm:p-6">
          <form action={importOrders} className="space-y-4">
            {user.role === "ADMIN" ? (
              <div>
                <label htmlFor="orgId" className="label">Organization</label>
                <select id="orgId" name="orgId" required className="input">
                  <option value="">Choose organization</option>
                  {orgs.map((org) => <option key={org.id} value={org.id}>{org.name}</option>)}
                </select>
              </div>
            ) : null}

            <div>
              <label htmlFor="file" className="label">Upload CSV</label>
              <label
                htmlFor="file"
                className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-stone-300 bg-cream-50/60 px-5 py-8 text-center transition hover:border-forest-400 hover:bg-forest-50/30"
              >
                <Upload className="h-6 w-6 text-forest-600" />
                <span className="mt-2 text-sm font-semibold text-ink-800">Choose a CSV file</span>
                <span className="mt-0.5 text-[11px] text-ink-400">Up to 2 MB · UTF-8</span>
                <input id="file" name="file" type="file" accept=".csv,text/csv" className="sr-only" />
              </label>
            </div>

            <div className="flex items-center gap-3">
              <span className="h-px flex-1 bg-stone-200" />
              <span className="text-[10px] font-bold uppercase tracking-wide text-ink-400">or paste rows</span>
              <span className="h-px flex-1 bg-stone-200" />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="csv" className="label mb-0">CSV content</label>
                <a href={sampleHref} download="creatorbridge_sample_orders.csv" className="inline-flex items-center gap-1 text-[11px] font-semibold text-forest-700 hover:underline">
                  <Download className="h-3 w-3" /> Download sample
                </a>
              </div>
              <textarea
                id="csv"
                name="csv"
                rows={9}
                className="input resize-y font-mono text-xs"
                placeholder={SAMPLE_ORDER_CSV}
              />
              <input type="hidden" name="filename" value="pasted_orders.csv" />
            </div>

            <div className="flex items-center justify-end gap-2">
              <Link href="/attribution" className="btn-outline">Cancel</Link>
              <button type="submit" className="btn-primary">
                <FileSpreadsheet className="h-4 w-4" /> Import & attribute
              </button>
            </div>
          </form>
        </Card>

        <div className="space-y-4">
          <Card className="p-5">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-amber-600" />
              <p className="font-display text-lg text-forest-900">Expected columns</p>
            </div>
            <div className="mt-3 space-y-2 text-xs text-ink-500">
              {[
                { column: "external_id", note: "required · order id (or order_id)" },
                { column: "order_date", note: "required · YYYY-MM-DD or DD/MM/YYYY" },
                { column: "total", note: "required · ETB amount" },
                { column: "customer_name", note: "optional" },
                { column: "status", note: "optional · completed, cancelled, refunded, partial_refund" },
                { column: "coupon_code", note: "optional · matched first" },
                { column: "refund_amount", note: "optional · reduces net revenue" },
              ].map((item) => (
                <div key={item.column} className="flex items-start gap-2">
                  <code className="rounded bg-cream-100 px-1.5 py-0.5 font-mono text-[10px] text-ink-800">{item.column}</code>
                  <span className="text-[11px] text-ink-400">{item.note}</span>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-5">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-forest-600" />
              <p className="font-display text-lg text-forest-900">Safe by default</p>
            </div>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-ink-500">
              <li>Duplicate orders (same organization + order id) are skipped, never overwritten.</li>
              <li>Every attribution stores method, rule version and matched booking.</li>
              <li>Invalid rows are reported without stopping the valid ones.</li>
            </ul>
            <InfoNote>Attribution matches sales under documented rules; it does not prove causation.</InfoNote>
          </Card>
        </div>
      </div>

      <Card className="mt-5 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4">
          <p className="font-display text-xl text-forest-900">Recent imports</p>
          <span className="text-[11px] text-ink-400">Newest first</span>
        </div>
        {recent.length === 0 ? (
          <div className="p-5">
            <EmptyState title="No imports yet" description="Your first import will appear here with its attribution summary." />
          </div>
        ) : (
          <div className="divide-y divide-stone-100">
            {recent.map((item) => (
              <div key={item.id} className="flex flex-col gap-2 px-5 py-3.5 sm:flex-row sm:items-center">
                <span className="grid h-9 w-9 place-items-center rounded-lg bg-cream-100 text-[10px] font-bold text-ink-500">
                  CSV
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-ink-800">{item.filename}</p>
                  <p className="text-[11px] text-ink-400">
                    {formatDateTime(item.createdAt)} · {item.organization.name}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge tone="green">{item.imported} imported</Badge>
                  <Badge tone="amber">{item.attributed} attributed</Badge>
                  {item.skipped > 0 ? <Badge tone="gray">{item.skipped} skipped</Badge> : null}
                </div>
                <Link href={`/attribution/import?batch=${item.id}`} className="btn-ghost btn-sm shrink-0">Report</Link>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
