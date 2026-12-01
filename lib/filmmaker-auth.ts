import { getSupabaseConfig, type DashboardSession } from "@/lib/auth";

export async function isFilmmakerSession(
  userId: string,
  session: DashboardSession,
): Promise<boolean> {
  const { url, anonKey } = getSupabaseConfig();
  const params = new URLSearchParams({
    select: "user_id",
    user_id: `eq.${userId}`,
    limit: "1",
  });
  const response = await fetch(
    `${url.replace(/\/$/, "")}/rest/v1/filmmaker_profiles?${params}`,
    {
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${session.access_token}`,
      },
      cache: "no-store",
    },
  );
  if (!response.ok) {
    console.error(`Filmmaker access check failed (${response.status}).`);
    throw new Error("Filmmaker access could not be verified.");
  }
  const rows = (await response.json()) as Array<{ user_id: string }>;
  return rows.some((row) => row.user_id === userId);
}

export function hasSameOrigin(request: Request): boolean {
  const requestOrigin = request.headers.get("origin");
  if (!requestOrigin) return false;
  try {
    return new URL(requestOrigin).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}
