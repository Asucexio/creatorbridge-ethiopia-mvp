/** Money is stored in santim (1 ETB = 100 santim) to avoid floating point drift. */

export function formatETB(cents: number, opts: { compact?: boolean; decimals?: boolean } = {}) {
  const birr = cents / 100;
  if (opts.compact && birr >= 1_000_000) {
    return `ETB ${(birr / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  }
  if (opts.compact && birr >= 10_000) {
    return `ETB ${(birr / 1_000).toFixed(0)}k`;
  }
  return `ETB ${birr.toLocaleString("en-US", {
    minimumFractionDigits: opts.decimals ? 2 : 0,
    maximumFractionDigits: opts.decimals ? 2 : 0,
  })}`;
}

export function parseETBToCents(input: string | number | null | undefined) {
  if (input === null || input === undefined || input === "") return null;
  const cleaned = String(input).replace(/[^0-9.]/g, "");
  if (!cleaned) return null;
  const value = Number(cleaned);
  if (!Number.isFinite(value) || value < 0) return null;
  return Math.round(value * 100);
}

export function formatNumber(value: number) {
  return value.toLocaleString("en-US");
}

export function formatPercent(value: number | null, digits = 1) {
  if (value === null || !Number.isFinite(value)) return "—";
  return `${value.toFixed(digits)}%`;
}

export function formatDate(date: Date | string) {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

export function formatDateTime(date: Date | string) {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function daysBetween(a: Date, b: Date) {
  return Math.round((a.getTime() - b.getTime()) / 86_400_000);
}
