import { NextResponse } from "next/server";
import {
  DASHBOARD_SESSION_COOKIE,
  getSupabaseConfig,
  serializeSessionCookie,
} from "@/lib/auth";
import { hasSameOrigin } from "@/lib/filmmaker-auth";
import { getFilmmakerProfile } from "@/lib/user-content";

export async function POST(request: Request) {
  if (!hasSameOrigin(request)) {
    return NextResponse.json({ error: "This sign-in request is not allowed." }, { status: 403 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Enter your email and password." }, { status: 400 });
  }
  if (!payload || typeof payload !== "object") {
    return NextResponse.json({ error: "Enter your email and password." }, { status: 400 });
  }

  const body = payload as Record<string, unknown>;
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!email || !password) {
    return NextResponse.json({ error: "Enter your email and password." }, { status: 400 });
  }

  const { url, anonKey } = getSupabaseConfig();
  const baseUrl = url.replace(/\/$/, "");
  const authResponse = await fetch(`${baseUrl}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: {
      apikey: anonKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email, password }),
    cache: "no-store",
  });
  if (!authResponse.ok) {
    return NextResponse.json(
      { error: "Email or password is incorrect, or the email is not confirmed." },
      { status: 401 },
    );
  }

  const auth = (await authResponse.json()) as {
    access_token?: string;
    refresh_token?: string;
    expires_at?: number;
    expires_in?: number;
    user?: { id?: string };
  };
  if (!auth.access_token || !auth.refresh_token || !auth.user?.id) {
    console.error("Supabase returned an incomplete filmmaker sign-in session.");
    return NextResponse.json({ error: "Your sign-in could not be verified." }, { status: 502 });
  }

  let isFilmmaker: boolean;
  try {
    isFilmmaker = await getFilmmakerProfile(auth.user.id, auth.access_token);
  } catch (error) {
    console.error("Filmmaker sign-in access check failed.", error);
    return NextResponse.json({ error: "Filmmaker access could not be verified." }, { status: 502 });
  }
  if (!isFilmmaker) {
    return NextResponse.json(
      { error: "This Zythea account does not have filmmaker access yet. Enable access using this same account." },
      { status: 403 },
    );
  }

  const expiresAt = Number(auth.expires_at) ||
    Math.floor(Date.now() / 1000) + (Number(auth.expires_in) || 3600);
  const response = NextResponse.json({ redirectTo: "/filmmaker/dashboard" });
  response.cookies.set(
    DASHBOARD_SESSION_COOKIE,
    serializeSessionCookie({
      access_token: auth.access_token,
      refresh_token: auth.refresh_token,
      expires_at: expiresAt,
      user_id: auth.user.id,
    }),
    {
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    },
  );
  return response;
}
