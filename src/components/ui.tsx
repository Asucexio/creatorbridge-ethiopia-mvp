import type { ReactNode } from "react";
import { toneClasses, type Tone } from "@/lib/status";

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  children,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="mb-7">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          {eyebrow ? (
            <p className="mb-1 text-[11px] font-bold uppercase tracking-[0.18em] text-amber-600">{eyebrow}</p>
          ) : null}
          <h1 className="font-display text-3xl tracking-tight text-forest-900 sm:text-[2rem]">{title}</h1>
          {description ? <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-ink-600">{description}</p> : null}
        </div>
        {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
      {children}
    </div>
  );
}

export function Badge({
  children,
  tone = "gray",
  className = "",
}: {
  children: ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return <span className={`chip ${toneClasses[tone]} ${className}`}>{children}</span>;
}

export function Card({ children, className = "", id }: { children: ReactNode; className?: string; id?: string }) {
  return <div className={`card ${className}`} id={id}>{children}</div>;
}

export function Avatar({
  name,
  tone = "forest",
  size = "md",
  ring = false,
}: {
  name: string;
  tone?: string;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  ring?: boolean;
}) {
  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
  const tones: Record<string, string> = {
    forest: "from-forest-600 to-forest-900 text-cream-50",
    amber: "from-amber-400 to-amber-600 text-forest-900",
    clay: "from-clay-500 to-clay-600 text-cream-50",
    purple: "from-violet-500 to-violet-700 text-cream-50",
    blue: "from-sky-500 to-sky-700 text-cream-50",
    rose: "from-rose-400 to-rose-600 text-cream-50",
  };
  const sizes = {
    xs: "h-7 w-7 text-[10px]",
    sm: "h-9 w-9 text-xs",
    md: "h-11 w-11 text-sm",
    lg: "h-14 w-14 text-lg",
    xl: "h-24 w-24 text-3xl",
  };
  return (
    <span
      className={`inline-grid shrink-0 place-items-center rounded-full bg-gradient-to-br font-bold tracking-wide ${tones[tone] ?? tones.forest} ${sizes[size]} ${ring ? "ring-4 ring-white" : ""}`}
      aria-hidden
    >
      {initials}
    </span>
  );
}

export function StatCard({
  label,
  value,
  sub,
  icon,
  tone = "green",
}: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  icon?: ReactNode;
  tone?: Tone;
}) {
  const iconTones: Record<Tone, string> = {
    green: "bg-forest-50 text-forest-700",
    amber: "bg-amber-100 text-amber-700",
    blue: "bg-sky-50 text-sky-700",
    red: "bg-rose-50 text-rose-700",
    gray: "bg-stone-100 text-stone-600",
    purple: "bg-violet-50 text-violet-700",
  };
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-ink-400">{label}</p>
        {icon ? <span className={`grid h-8 w-8 place-items-center rounded-lg ${iconTones[tone]}`}>{icon}</span> : null}
      </div>
      <p className="mt-3 font-display text-[1.65rem] leading-none tracking-tight text-forest-900">{value}</p>
      {sub ? <p className="mt-2 text-xs leading-relaxed text-ink-400">{sub}</p> : null}
    </Card>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-stone-300 bg-cream-50/60 px-6 py-14 text-center">
      {icon ? (
        <span className="mb-3 grid h-11 w-11 place-items-center rounded-full bg-white text-forest-600 shadow-sm ring-1 ring-stone-200">
          {icon}
        </span>
      ) : null}
      <p className="font-display text-lg text-forest-900">{title}</p>
      {description ? <p className="mt-1 max-w-md text-sm leading-relaxed text-ink-400">{description}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function Progress({ value, tone = "forest" }: { value: number; tone?: "forest" | "amber" }) {
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-stone-100">
      <div
        className={`h-full rounded-full ${tone === "amber" ? "bg-amber-500" : "bg-forest-600"}`}
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  );
}

export function InfoNote({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-xl border border-amber-200/70 bg-amber-100/40 px-4 py-3 text-xs leading-relaxed text-amber-900">
      {children}
    </div>
  );
}
