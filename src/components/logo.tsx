import Link from "next/link";

export default function Logo({
  size = "md",
  light = false,
}: {
  size?: "sm" | "md" | "lg";
  light?: boolean;
}) {
  const dims = size === "lg" ? "h-11 w-11" : size === "sm" ? "h-8 w-8" : "h-9 w-9";
  const text = size === "lg" ? "text-2xl" : size === "sm" ? "text-base" : "text-lg";
  return (
    <Link href="/" className="group inline-flex items-center gap-2.5">
      <span
        className={`${dims} grid place-items-center rounded-xl bg-forest-800 text-amber-400 shadow-sm ring-1 ring-forest-900/10 transition group-hover:bg-forest-700`}
      >
        <svg viewBox="0 0 24 24" fill="none" className="h-[62%] w-[62%]" aria-hidden>
          <path d="M3 17.5h18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path
            d="M5 17.5v-4.2c0-4 3.1-6.8 7-6.8s7 2.8 7 6.8v4.2"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path d="M9.2 17.5v-3.4M14.8 17.5v-3.4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M12 3v3.4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      </span>
      <span className={`font-display ${text} leading-none ${light ? "text-cream-50" : "text-forest-900"}`}>
        Creator<span className={light ? "text-amber-400" : "text-amber-600"}>Bridge</span>
        <span
          className={`ml-1 align-middle font-sans text-[9px] font-bold uppercase tracking-[0.18em] ${
            light ? "text-cream-200/60" : "text-ink-400"
          }`}
        >
          ET
        </span>
      </span>
    </Link>
  );
}


