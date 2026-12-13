import { NextResponse, connection } from "next/server";
import Ajv from "ajv";
import { dbRequest } from "../../../lib/lab5-db";



const columns = "id,title,description,city,rent,status";

interface DraftInput {
  title: string;
  description: string;
  city: string;
  rent: number;
}

const validateSchema = new Ajv().compile({
  type: "object",
  additionalProperties: false,
  required: ["title", "description", "city", "rent"],
  properties: {
    title: { type: "string", minLength: 1, maxLength: 150 },
    description: { type: "string", minLength: 1, maxLength: 2000 },
    city: { type: "string", minLength: 1, maxLength: 100 },
    rent: { type: "number", minimum: 0, maximum: 99999999.99 },
  },
});

function validate(input: unknown): input is DraftInput {
  return Boolean(validateSchema(input));
}

function error(message: string, status: number) {
  return NextResponse.json(
    { error: message },
    { status, headers: { "Cache-Control": "no-store" } }
  );
}

export async function GET() {
  await connection();
  try {
    const response = await dbRequest(
      `/rest/v1/properties?select=${columns}&status=eq.approved&order=title.asc`
    );

    if (!response.ok) {
      return error("Unable to load properties.", 502);
    }

    return NextResponse.json(await response.json(), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return error("Property service unavailable.", 503);
  }
}

export async function POST(request: Request) {
  const authorization = request.headers.get("authorization");
  const token = authorization?.match(/^Bearer ([^\s]+)$/i)?.[1];

  if (!token) {
    return error("Authentication required.", 401);
  }

  let input: unknown;

  try {
    input = await request.json();
  } catch {
    return error("Invalid JSON.", 400);
  }

  if (
    !validate(input) ||
    !input.title.trim() ||
    !input.description.trim() ||
    !input.city.trim()
  ) {
    return error("Invalid property information.", 400);
  }

  try {
    const auth = await dbRequest("/auth/v1/user", {}, token);

    if (!auth.ok) {
      return error("Unable to authenticate.", 401);
    }

    const user = await auth.json();

    if (typeof user.id !== "string") {
      return error("Authentication required.", 401);
    }

    const response = await dbRequest(
      `/rest/v1/properties?select=${columns}`,
      {
        method: "POST",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify({
          title: input.title.trim(),
          description: input.description.trim(),
          city: input.city.trim(),
          rent: input.rent,
          owner_id: user.id,
          status: "draft",
        }),
      },
      token
    );

    if (response.status === 403) {
      return error("Permission denied.", 403);
    }

    if (!response.ok) {
      return error("Unable to create property.", 502);
    }

    return NextResponse.json(await response.json(), {
      status: 201,
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return error("Property service unavailable.", 503);
  }
}
