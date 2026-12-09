import { NextResponse } from "next/server";
import { getSupabaseAdminConfig, getSupabaseConfig } from "@/lib/auth";
import { hasSameOrigin } from "@/lib/filmmaker-auth";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const userIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function getSignupErrorDetails(payload: unknown): { code?: string; message?: string } {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return {};
  }

  const body = payload as Record<string, unknown>;
  const code = [body.error_code, body.code]
    .find((value): value is string => typeof value === "string" && value.trim().length > 0)
    ?.trim();
  const message = [body.msg, body.message, body.error_description]
    .find((value): value is string => typeof value === "string" && value.trim().length > 0)
    ?.trim();

  return { code, message };
}

function getSignupErrorMessage(
  status: number,
  code: string | undefined,
  message: string | undefined,
): string {
  const normalizedCode = code?.toLowerCase();

  if (
    normalizedCode &&
    ["email_exists", "user_already_exists", "user_already_registered"].includes(normalizedCode)
  ) {
    return "An account may already exist for this email. Try signing in instead.";
  }
  if (
    normalizedCode &&
    ["weak_password", "password_too_short", "password_too_weak"].includes(normalizedCode)
  ) {
    return "Choose a stronger password and try again.";
  }
  if (
    status === 429 ||
    normalizedCode === "over_email_send_rate_limit" ||
    normalizedCode === "email_rate_limit_exceeded"
  ) {
    return "Too many signup attempts. Please wait a few minutes and try again.";
  }
  if (normalizedCode === "signup_disabled") {
    return "New filmmaker signups are currently unavailable. Please contact support.";
  }
  if (status >= 500) {
    return "The account service is temporarily unavailable. Please try again later.";
  }
  if (message) {
    return message;
  }

  return `Signup was rejected by the account service (HTTP ${status}). Please check the signup settings and try again.`;
}

function getSignupErrorStatus(status: number): number {
  if (status === 422 || status === 409) {
    return 409;
  }
  if (status === 429) {
    return 429;
  }
  if (status >= 400 && status < 500 && status !== 401 && status !== 403 && status !== 404) {
    return status;
  }
  return 502;
}

async function removeAuthUser(userId: string, url: string, serviceRoleKey: string) {
  try {
    const response = await fetch(`${url.replace(/\/$/, "")}/auth/v1/admin/users/${userId}`, {
      method: "DELETE",
      headers: {
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
      },
      cache: "no-store",
    });
    if (!response.ok) {
      console.error(`Incomplete filmmaker signup cleanup failed (${response.status}).`);
    }
  } catch (error) {
    console.error("Incomplete filmmaker signup cleanup request failed.", error);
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

  let url: string;
  let anonKey: string;
  let serviceRoleKey: string;
  try {
    ({ url, anonKey } = getSupabaseConfig());
    ({ serviceRoleKey } = getSupabaseAdminConfig());
  } catch (error) {
    console.error("Filmmaker signup configuration is unavailable.", error);
    const missingVariable =
      error instanceof Error
        ? /^Missing required environment variable: ([A-Z0-9_]+)$/.exec(error.message)?.[1]
        : undefined;
    return NextResponse.json(
      {
        error: missingVariable
          ? `Signup is misconfigured: add ${missingVariable} as a server environment variable and redeploy.`
          : "Account creation is temporarily unavailable. Please try again later.",
      },
      { status: 500 },
    );
  }

  const baseUrl = url.replace(/\/$/, "");
  const emailRedirectTo = new URL(
    "/filmmaker/login?confirmed=1",
    process.env.APP_URL ?? request.url,
  ).toString();
  const signupUrl = new URL(`${baseUrl}/auth/v1/signup`);
  signupUrl.searchParams.set("redirect_to", emailRedirectTo);

  let signupResponse: Response;
  try {
    signupResponse = await fetch(signupUrl, {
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
  } catch (error) {
    console.error("Filmmaker signup request failed.", error);
    return NextResponse.json(
      { error: "The account service could not be reached. Please try again later." },
      { status: 502 },
    );
  }

  if (!signupResponse.ok) {
    let payload: unknown;
    try {
      payload = await signupResponse.json();
    } catch (error) {
      console.error(`Supabase signup returned a non-JSON error (${signupResponse.status}).`, error);
    }

    const details = getSignupErrorDetails(payload);
    if (!details.message && !details.code) {
      console.error(`Supabase signup failed without a readable error (${signupResponse.status}).`);
    } else {
      console.error("Supabase signup was rejected.", {
        status: signupResponse.status,
        code: details.code,
      });
    }
    return NextResponse.json(
      {
        error: getSignupErrorMessage(signupResponse.status, details.code, details.message),
      },
      { status: getSignupErrorStatus(signupResponse.status) },
    );
  }

  let signup: {
    id?: string;
    identities?: unknown[];
    user?: {
      id?: string;
      identities?: unknown[];
    };
  };
  try {
    signup = (await signupResponse.json()) as typeof signup;
  } catch (error) {                                                                                                                              
    console.error("Supabase returned an invalid filmmaker signup response.", error);
    return NextResponse.json(
      { error: "The account service returned an invalid response. Please try again later." },
      { status: 502 },
    );
  }
  const createdUser = signup.user ?? signup;
  const userId = createdUser.id;

  if (!userId || !userIdPattern.test(userId)) {
    console.error("Supabase returned an invalid user after filmmaker signup.");
    return NextResponse.json(
      { error: "The account service returned an invalid user. Please try again later." },
      { status: 502 },
    );
  }

  if (!Array.isArray(createdUser.identities) || createdUser.identities.length === 0) {
    const resendUrl = new URL(`${baseUrl}/auth/v1/resend`);
    resendUrl.searchParams.set("redirect_to", emailRedirectTo);

    let resendResponse: Response;
    try {
      resendResponse = await fetch(resendUrl, {
        method: "POST",
        headers: {
          apikey: anonKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ type: "signup", email }),
        cache: "no-store",
      });
    } catch (error) {
      console.error("Filmmaker confirmation resend request failed.", error);
      return NextResponse.json(
        { error: "We couldn't request a confirmation email. Please try again later." },
        { status: 502 },
      );
    }

    if (!resendResponse.ok) {
      console.error(`Filmmaker confirmation resend was rejected (${resendResponse.status}).`);
      return NextResponse.json(
        {
          error:
            resendResponse.status === 429
              ? "Too many confirmation requests. Please wait a few minutes and try again."
              : "We couldn't request a confirmation email. Check your email address and try again.",
        },
        { status: resendResponse.status === 429 ? 429 : 502 },
      );
    }

    return NextResponse.json(
      {
        message:
          "A confirmation email was requested only if this account is still unconfirmed; this does not guarantee delivery. Check your inbox and spam folder. If the account is already confirmed, sign in instead. If no email arrives, the site administrator must check Supabase Auth SMTP settings and email logs.",
      },
      { status: 202 },
    );
  }

  const adminHeaders = {
    apikey: serviceRoleKey,
    Authorization: `Bearer ${serviceRoleKey}`,
    "Content-Type": "application/json",
    Prefer: "resolution=ignore-duplicates,return=minimal",
  };
  let filmmakerResponse: Response;
  let creatorResponse: Response;
  try {
    [filmmakerResponse, creatorResponse] = await Promise.all([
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
  } catch (error) {
    console.error("Filmmaker profile creation request failed.", error);
    await removeAuthUser(userId, baseUrl, serviceRoleKey);
    return NextResponse.json(
      { error: "Account setup could not be completed. Please try again later." },
      { status: 502 },
    );
  }

  if (!filmmakerResponse.ok || !creatorResponse.ok) {
    console.error(
      `Filmmaker account setup failed (filmmaker: ${filmmakerResponse.status}, creator: ${creatorResponse.status}).`,
    );
    await removeAuthUser(userId, baseUrl, serviceRoleKey);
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
