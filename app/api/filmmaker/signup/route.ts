import { NextResponse } from "next/server";
import { getSupabaseAdminConfig, getSupabaseConfig } from "@/lib/auth";
import { hasSameOrigin } from "@/lib/filmmaker-auth";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const userIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function removeAuthUser(userId: string) {
  const { url, serviceRoleKey } = getSupabaseAdminConfig();
  const response = await fetch(
    `${url.replace(/\/$/, "")}/auth/v1/admin/users/${userId}`,
    {
      method: "DELETE",
      headers: {
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
      },
      cache: "no-store",
    },
  );
  if (!response.ok) {
    console.error(`Incomplete filmmaker signup cleanup failed (${response.status}).`);
  }
}

export async function POST(request: Request) {
  if (!hasSameOrigin(request)) {
    return NextResponse.json({ error: "This signup request is not allowed." }, { status: 403 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Enter your name, email, and password." }, { status: 400 });
  }
  if (!payload || typeof payload !== "object") {
    return NextResponse.json({ error: "Enter your name, email, and password." }, { status: 400 });
  }

  const body = payload as Record<string, unknown>;
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!name || name.length > 80 || !emailPattern.test(email) || email.length > 254) {
    return NextResponse.json({ error: "Enter a valid name and email address." }, { status: 400 });
  }
  if (password.length < 8 || password.length > 128) {
    return NextResponse.json({ error: "Use a password between 8 and 128 characters." }, { status: 400 });
  }

  const { url, anonKey } = getSupabaseConfig();
  const { serviceRoleKey } = getSupabaseAdminConfig();
  const baseUrl = url.replace(/\/$/, "");
  const emailRedirectTo = new URL("/filmmaker/login?confirmed=1", request.url).toString();
  const signupUrl = new URL(`${baseUrl}/auth/v1/signup`);
  signupUrl.searchParams.set("redirect_to", emailRedirectTo);

  const signupResponse = await fetch(signupUrl, {
    method: "POST",
    headers: {
      apikey: anonKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email,
      password,
      data: { full_name: name },
    }),
    cache: "no-store",
  });

  if (!signupResponse.ok) {
    const details = (await signupResponse.json().catch(() => ({}))) as {
      msg?: string;
      message?: string;
    };
    return NextResponse.json(
      { error: details.msg || details.message || "Your account could not be created." },
      { status: signupResponse.status === 422 ? 409 : 400 },
    );
  }

  const signup = (await signupResponse.json()) as {
    user?: {
      id?: string;
      identities?: unknown[];
    };
  };
  const userId = signup.user?.id;

  if (!userId || !userIdPattern.test(userId)) {
    console.error("Supabase returned an invalid user after filmmaker signup.");
    return NextResponse.json({ error: "Your account could not be created." }, { status: 502 });
  }

  if (!Array.isArray(signup.user?.identities) || signup.user.identities.length === 0) {
    return NextResponse.json(
      { message: "If this email can be registered, check your inbox to confirm your account." },
      { status: 202 },
    );
  }

  const adminHeaders = {
    apikey: serviceRoleKey,
    Authorization: `Bearer ${serviceRoleKey}`,
    "Content-Type": "application/json",
    Prefer: "resolution=ignore-duplicates,return=minimal",
  };
  const [filmmakerResponse, creatorResponse] = await Promise.all([
    fetch(`${baseUrl}/rest/v1/filmmaker_profiles?on_conflict=user_id`, {
      method: "POST",
      headers: adminHeaders,
      body: JSON.stringify({ user_id: userId }),
      cache: "no-store",
    }),
    fetch(`${baseUrl}/rest/v1/creator_profiles?on_conflict=user_id`, {
      method: "POST",
      headers: adminHeaders,
      body: JSON.stringify({
        user_id: userId,
        display_name: name,
        searchable: false,
      }),
      cache: "no-store",
    }),
  ]);

  if (!filmmakerResponse.ok || !creatorResponse.ok) {
    console.error(
      `Filmmaker account setup failed (filmmaker: ${filmmakerResponse.status}, creator: ${creatorResponse.status}).`,
    );
    await removeAuthUser(userId);
    return NextResponse.json(
      { error: "Your account setup failed. Please try again later." },
      { status: 502 },
    );
  }

  return NextResponse.json(
    { message: "Account created. Check your email to confirm it, then sign in here." },
    { status: 201 },
  );
}
