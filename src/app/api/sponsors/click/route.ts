import { NextResponse } from "next/server";
import {
  eligibleSponsors,
  placement,
  validId
} from "../../../../lib/sponsor-db";
import {
  selectSponsor,
  validateSponsorUrl
} from "../../../../lib/sponsor-matching";

function error(message: string, status: number) {
  return NextResponse.json({ error: message }, {
    status,
    headers: { "Cache-Control": "no-store" }
  });
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;

  if ([...params.keys()].some(
    key => !["propertyId", "sponsorId"].includes(key)
  )) {
    return error("Unsafe sponsor destination.", 400);
  }

  if (["propertyId", "sponsorId"].some(
    key => params.getAll(key).length !== 1
  )) {
    return error("Invalid sponsor request.", 400);
  }

  const propertyId = params.get("propertyId");
  const sponsorId = params.get("sponsorId");

  if (!validId(propertyId) || !validId(sponsorId)) {
    return error("Invalid sponsor request.", 400);
  }

  try {
    const candidates = await eligibleSponsors(propertyId);
    const sponsor = candidates.find(
      candidate => candidate.sponsor_id === sponsorId
    );

    if (!sponsor) {
      return error("Sponsor unavailable.", 404);
    }

    const destination = validateSponsorUrl(
      sponsor.destination_url
    );

    if (!destination.ok) {
      return error(destination.error, 400);
    }

    if (!selectSponsor({ placement }, [sponsor])) {
      return error("Sponsor unavailable.", 404);
    }

    return NextResponse.redirect(destination.url, {
      status: 302,
      headers: {
        "Cache-Control": "no-store",
        "Referrer-Policy": "no-referrer"
      }
    });
  } catch {
    return error("Sponsor service unavailable.", 503);
  }
}
