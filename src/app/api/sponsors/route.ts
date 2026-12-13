import { NextResponse } from "next/server";
import {
  eligibleSponsors,
  recordImpression,
  placement,
  validId
} from "../../../lib/sponsor-db";
import { selectSponsor } from "../../../lib/sponsor-matching";

function reply(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "no-store" }
  });
}

export async function GET(request: Request) {
  const propertyId = new URL(request.url)
    .searchParams.get("propertyId");

  if (!validId(propertyId)) {
    return reply({ error: "Invalid property ID." }, 400);
  }

  try {
    const candidates = await eligibleSponsors(propertyId);
    const sponsor = selectSponsor({ placement }, candidates);

    return reply({
      sponsor: sponsor ? {
        id: sponsor.sponsor_id,
        name: sponsor.name,
        description: sponsor.description,
        disclosure: "Sponsored Partner",
        clickUrl: `/api/sponsors/click?propertyId=${propertyId}&sponsorId=${sponsor.sponsor_id}`
      } : null,
      fallback: sponsor ? null :
        "Explore your neighborhood and support local businesses."
    });
  } catch {
    return reply({ error: "Sponsor service unavailable." }, 503);
  }
}

export async function POST(request: Request) {
  try {
    const input = await request.json().catch(() => null);

    if (!input ||
        !validId(input.propertyId) ||
        !validId(input.sponsorId)) {
      return reply({ error: "Invalid impression." }, 400);
    }

    const recorded = await recordImpression(
      input.propertyId, input.sponsorId
    );

    return reply({ recorded }, recorded ? 201 : 409);
  } catch {
    return reply({ error: "Impression service unavailable." }, 503);
  }
}
