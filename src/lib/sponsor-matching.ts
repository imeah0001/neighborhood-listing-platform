export interface SponsorCandidate {
  sponsor_id: string;
  name: string;
  description: string;
  tier: string;
  destination_url: string;
  exact_zip: boolean;
  distance_miles: number;
  impressions: number;
  daily_cap: number;
}

export interface SponsorContext {
  placement: string;
}

const tiers: Record<string, number> = {
  Platinum: 3,
  Gold: 2,
  Silver: 1,
};

export function validateSponsorUrl(value: unknown) {
  const invalid = {
    ok: false as const,
    error: "Unsafe sponsor destination.",
  };

  if (typeof value !== "string" || /[\s\u0000-\u001f\u007f\\]/u.test(value)) return invalid;

  try {
    const url = new URL(value);

    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      url.port ||
      url.hostname !== "example.com"
    ) {
      return invalid;
    }

    return { ok: true as const, url: url.href };
  } catch {
    return invalid;
  }
}

export function selectSponsor(
  context: SponsorContext,
  candidates: SponsorCandidate[]
): SponsorCandidate | null {
  if (context.placement !== "property-card") return null;

  const eligible = candidates.filter((sponsor) =>
    Object.hasOwn(tiers, sponsor.tier) &&
    Number.isFinite(sponsor.distance_miles) &&
    sponsor.distance_miles >= 0 &&
    sponsor.distance_miles <= 2 &&
    sponsor.impressions >= 0 &&
    sponsor.impressions < sponsor.daily_cap &&
    validateSponsorUrl(sponsor.destination_url).ok
  );

  eligible.sort((a, b) =>
    Number(b.exact_zip) - Number(a.exact_zip) ||
    tiers[b.tier] - tiers[a.tier] ||
    a.distance_miles - b.distance_miles ||
    a.impressions - b.impressions ||
    (a.sponsor_id < b.sponsor_id ? -1 : a.sponsor_id > b.sponsor_id ? 1 : 0)
  );

  return eligible[0] ?? null;
}
