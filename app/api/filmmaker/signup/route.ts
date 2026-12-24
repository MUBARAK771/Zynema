import { NextResponse } from "next/server";
import {
  getRequestSession,
  getSupabaseAdminConfig,
  getSupabaseConfig,
  type DashboardSession,
} from "@/lib/auth";
import { hasSameOrigin } from "@/lib/filmmaker-auth";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const userIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type SupabaseAuthResponse = {
  access_token?: string;
  refresh_token?: string;
  expires_at?: number;
  expires_in?: number;
  user?: { id?: string; email?: string | null };
};

function getSession(auth: SupabaseAuthResponse): DashboardSession | null {
  const userId = auth.user?.id;
  if (
    !userId ||
    !userIdPattern.test(userId) ||
    !auth.access_token ||
    !auth.refresh_token
  ) {
    return null;
  }

  return {
    access_token: auth.access_token,
    refresh_token: auth.refresh_token,
    expires_at:
      Number(auth.expires_at) ||
      Math.floor(Date.now() / 1000) + (Number(auth.expires_in) || 3600),
    user_id: userId,
  };
}

export async function POST(request: Request) {
  if (!hasSameOrigin(request)) {
    return NextResponse.json({ error: "This account request is not allowed." }, { status: 403 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Enter the name, email, and password for your Zythea viewer account." },
      { status: 400 },
    );
  }
  if (!payload || typeof payload !== "object") {
    return NextResponse.json(
      { error: "Enter the name, email, and password for your Zythea viewer account." },
      { status: 400 },
    );
  }

  const body = payload as Record<string, unknown>;
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!name || name.length > 80 || !emailPattern.test(email) || email.length > 254) {
    return NextResponse.json(
      { error: "Enter a valid filmmaker name and viewer account email." },
      { status: 400 },
    );
  }
  if (password.length < 8 || password.length > 128) {
    return NextResponse.json(
      { error: "Enter the password for your viewer account (8 to 128 characters)." },
      { status: 400 },
    );
  }

  let session: DashboardSession | null = null;
  let accountEmail: string | null = null;
  try {
    const currentSession = await getRequestSession();
    if (currentSession) {
      if (currentSession.user.email?.toLowerCase() !== email) {
        return NextResponse.json(
          { error: "Use the email address for the Zythea viewer account you are signed in with." },
          { status: 400 },
        );
      }
      session = currentSession.session;
      accountEmail = currentSession.user.email;
    }
  } catch (error) {
    console.error("Existing viewer session could not be verified for filmmaker application.", error);
    return NextResponse.json(
      { error: "Your signed-in account could not be verified. Please sign in again." },
      { status: 502 },
    );
  }

  let url: string;
  let anonKey: string;
  let serviceRoleKey: string;
  try {
    ({ url, anonKey } = getSupabaseConfig());
    ({ serviceRoleKey } = getSupabaseAdminConfig());
  } catch (error) {
    console.error("Filmmaker application configuration is unavailable.", error);
    return NextResponse.json(
      { error: "Filmmaker application setup is temporarily unavailable." },
      { status: 500 },
    );
  }

  const baseUrl = url.replace(/\/$/, "");
  if (!session) {
    let authResponse: Response;
    try {
      authResponse = await fetch(`${baseUrl}/auth/v1/token?grant_type=password`, {
        method: "POST",
        headers: {
          apikey: anonKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
        cache: "no-store",
      });
    } catch (error) {
      console.error("Viewer account verification request failed.", error);
      return NextResponse.json(
        { error: "The account service could not be reached. Please try again later." },
        { status: 502 },
      );
    }

    if (!authResponse.ok) {
      return NextResponse.json(
        {
          error:
            "We couldn't verify that viewer account. Use the same email and password as your Zythea account, and confirm your email first.",
        },
        { status: 401 },
      );
    }

    let auth: SupabaseAuthResponse;
    try {
      auth = (await authResponse.json()) as SupabaseAuthResponse;
    } catch (error) {
      console.error("Supabase returned an invalid session.", error);
      return NextResponse.json(
        { error: "The account service returned an invalid response. Please try again later." },
        { status: 502 },
      );
    }
    session = getSession(auth);
    accountEmail = auth.user?.email ?? null;
  }

  if (!session || accountEmail?.toLowerCase() !== email) {
    console.error("Supabase returned an incomplete or mismatched viewer session.");
    return NextResponse.json(
      { error: "Your Zythea account could not be verified. Please try signing in again." },
      { status: 502 },
    );
  }

  const existingApplicationParams = new URLSearchParams({
    select: "status",
    user_id: `eq.${session.user_id}`,
    limit: "1",
  });
  let existingApplicationResponse: Response;
  try {
    existingApplicationResponse = await fetch(
      `${baseUrl}/rest/v1/filmmaker_applications?${existingApplicationParams}`,
      {
        headers: {
          apikey: serviceRoleKey,
          Authorization: `Bearer ${serviceRoleKey}`,
        },
        cache: "no-store",
      },
    );
  } catch (error) {
    console.error("Filmmaker application lookup failed.", error);
    return NextResponse.json(
      { error: "Your application status could not be verified. Please try again later." },
      { status: 502 },
    );
  }

  if (!existingApplicationResponse.ok) {
    console.error(
      `Filmmaker application lookup failed (${existingApplicationResponse.status}).`,
    );
    return NextResponse.json(
      { error: "Your application status could not be verified. Please try again later." },
      { status: 502 },
    );
  }

  let existingApplications: Array<{ status?: string }>;
  try {
    existingApplications =
      (await existingApplicationResponse.json()) as Array<{ status?: string }>;
  } catch (error) {
    console.error("Filmmaker application lookup returned invalid data.", error);
    return NextResponse.json(
      { error: "Your application status could not be verified. Please try again later." },
      { status: 502 },
    );
  }

  const existingStatus = existingApplications[0]?.status;
  if (existingStatus === "approved") {
    return NextResponse.json({
      message: "Your filmmaker application is already approved.",
    });
  }
  if (existingStatus === "under_review" || existingStatus === "suspended") {
    return NextResponse.json({
      message: "Your filmmaker application is already under review or suspended.",
    });
  }

  let applicationResponse: Response;
  try {
    applicationResponse = await fetch(
      `${baseUrl}/rest/v1/filmmaker_applications?on_conflict=user_id`,
      {
        method: "POST",
        headers: {
          apikey: serviceRoleKey,
          Authorization: `Bearer ${serviceRoleKey}`,
          "Content-Type": "application/json",
          Prefer: "resolution=merge-duplicates,return=minimal",
        },
        body: JSON.stringify({
          user_id: session.user_id,
          full_name: name,
          professional_email: email,
          status: "pending",
        }),
        cache: "no-store",
      },
    );
  } catch (error) {
    console.error("Filmmaker application request failed.", error);
    return NextResponse.json(
      { error: "Your application could not be submitted. Please try again later." },
      { status: 502 },
    );
  }

  if (!applicationResponse.ok) {
    console.error(
      `Filmmaker application setup failed (${applicationResponse.status}).`,
    );
    return NextResponse.json(
      { error: "Your application could not be submitted. Please try again later." },
      { status: 502 },
    );
  }

  return NextResponse.json({
    message: "Filmmaker application submitted. It is pending review.",
  });
}
