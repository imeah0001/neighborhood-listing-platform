import "server-only";
import { dbRequest } from "./lab5-db";
import type { SponsorCandidate } from "./sponsor-matching";

export const placement = "property-card";

export function validId(value: unknown): value is string {
  return typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

export async function eligibleSponsors(propertyId: string) {
  const response = await dbRequest(
    "/rest/v1/rpc/lab6_eligible_sponsors",
    {
      method: "POST",
      body: JSON.stringify({
        p_property_id: propertyId,
        p_placement: placement
      })
    }
  );

  if (!response.ok) throw new Error("Sponsor query failed");

  const rows = await response.json();

  if (!Array.isArray(rows)) throw new Error("Invalid sponsor response");

  return rows as SponsorCandidate[];
}

export async function recordImpression(
  propertyId: string,
  sponsorId: string
) {
  const response = await dbRequest(
    "/rest/v1/rpc/lab6_record_impression",
    {
      method: "POST",
      body: JSON.stringify({
        p_property_id: propertyId,
        p_sponsor_id: sponsorId,
        p_placement: placement
      })
    }
  );

  if (!response.ok) throw new Error("Impression failed");

  return (await response.json()) === true;
}
