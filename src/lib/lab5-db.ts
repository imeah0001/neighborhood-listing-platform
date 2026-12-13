import "server-only";

export function dbConfig() {
  const url = process.env.LAB5_SUPABASE_URL;
  const key = process.env.LAB5_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !key || !key.startsWith("sb_publishable_")) {
    throw new Error("Database configuration unavailable");
  }

  return { url, key };
}

export async function dbRequest(
  path: string,
  options: RequestInit = {},
  token?: string
) {
  const { url, key } = dbConfig();
  const headers = new Headers(options.headers);

  headers.set("apikey", key);
  headers.set("Content-Type", "application/json");

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  return fetch(`${url}${path}`, {
    ...options,
    headers,
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
}
