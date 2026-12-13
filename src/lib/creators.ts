export function platformsOf(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return raw
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }
}

export function languagesOf(raw: string | null | undefined): string[] {
  return (raw ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function startingRate(rates: Array<{ priceCents: number }>) {
  if (rates.length === 0) return null;
  return Math.min(...rates.map((rate) => rate.priceCents));
}

export function followerLabel(followers: number) {
  if (followers >= 1_000_000) return `${(followers / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (followers >= 1_000) return `${(followers / 1_000).toFixed(1).replace(/\.0$/, "")}k`;
  return String(followers);
}
