"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { Clapperboard } from "lucide-react";
import { useRouter } from "next/navigation";

export default function FilmmakerAuthForm({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const isSignup = mode === "signup";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("confirmed") === "1") {
      setMessage("Email confirmed. Sign in to open your filmmaker dashboard.");
    } else if (params.get("account") === "regular") {
      setError("This is not a filmmaker account. Create a filmmaker account to continue.");
    }
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    setBusy(true);

    try {
      const response = await fetch(`/api/filmmaker/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(
          isSignup ? { name: name.trim(), email: email.trim(), password } : { email: email.trim(), password },
        ),
      });
      const responseBody = await response.text();
      let result: { message?: string; error?: string; redirectTo?: string } | null = null;
      if (responseBody.trim()) {
        try {
          const parsed: unknown = JSON.parse(responseBody);
          if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
            result = parsed as { message?: string; error?: string; redirectTo?: string };
          }
        } catch {
          result = null;
        }
      }

      const action = isSignup ? "Account creation" : "Sign-in";
      if (!response.ok) {
        throw new Error(
          result?.error || `${action} failed (HTTP ${response.status}). Please try again later.`,
        );
      }
      if (!result) {
        throw new Error(`${action} returned an invalid response. Please try again later.`);
      }

      if (isSignup) {
        setMessage(result.message || "Account created. Check your email to confirm it.");
        setPassword("");
        return;
      }

      router.replace(result.redirectTo || "/filmmaker/dashboard");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#0b0c0e] px-4 py-10 text-zinc-100">
      <section className="w-full max-w-md rounded-2xl border border-[#292b30] bg-[#15171a] p-6 shadow-2xl sm:p-8">
        <Link href="/filmmaker/login" className="mb-7 inline-flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#ff3d00]/15 text-[#ff765c]">
            <Clapperboard size={23} />
          </span>
          <span>
            <span className="block font-bold text-white">Zynema</span>
            <span className="block text-xs text-zinc-500">Filmmaker Studio</span>
          </span>
        </Link>

        <h1 className="text-2xl font-bold text-white">
          {isSignup ? "Create a filmmaker account" : "Filmmaker sign in"}
        </h1>
        <p className="mt-2 text-sm leading-6 text-zinc-400">
          {isSignup
            ? "Create a separate account for publishing and managing your videos."
            : "Sign in to manage your published videos and upload new work."}
        </p>

        <form onSubmit={submit} className="mt-6 space-y-4">
          {isSignup ? (
            <label className="block text-sm text-zinc-300">
              Display name
              <input
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={80}
                autoComplete="name"
                required
                className="mt-2 w-full rounded-lg border border-[#34363a] bg-[#101215] px-3 py-2.5 text-sm text-white outline-none focus:border-[#ff765c]"
              />
            </label>
          ) : null}
          <label className="block text-sm text-zinc-300">
            Email address
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              maxLength={254}
              autoComplete="email"
              required
              className="mt-2 w-full rounded-lg border border-[#34363a] bg-[#101215] px-3 py-2.5 text-sm text-white outline-none focus:border-[#ff765c]"
            />
          </label>
          <label className="block text-sm text-zinc-300">
            Password
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              minLength={8}
              maxLength={128}
              autoComplete={isSignup ? "new-password" : "current-password"}
              required
              className="mt-2 w-full rounded-lg border border-[#34363a] bg-[#101215] px-3 py-2.5 text-sm text-white outline-none focus:border-[#ff765c]"
            />
            {isSignup ? <span className="mt-1 block text-xs text-zinc-500">Use at least 8 characters.</span> : null}
          </label>

          {error ? (
            <p role="alert" className="rounded-lg border border-red-900/60 bg-red-950/30 p-3 text-sm text-red-200">
              {error}
            </p>
          ) : null}
          {message ? (
            <p role="status" className="rounded-lg border border-emerald-900/60 bg-emerald-950/30 p-3 text-sm text-emerald-200">
              {message}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-lg bg-[#f04427] px-5 py-3 text-sm font-semibold text-white hover:bg-[#ff6040] disabled:cursor-wait disabled:opacity-60"
          >
            {busy
              ? isSignup ? "Creating account…" : "Signing in…"
              : isSignup ? "Create filmmaker account" : "Sign in"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-zinc-400">
          {isSignup ? "Already have a filmmaker account?" : "Need a filmmaker account?"}{" "}
          <Link
            href={isSignup ? "/filmmaker/login" : "/filmmaker/signup"}
            className="font-semibold text-[#ff765c] hover:text-white"
          >
            {isSignup ? "Sign in" : "Create account"}
          </Link>
        </p>
        <Link href="/" className="mt-4 block text-center text-xs text-zinc-500 hover:text-zinc-300">
          Return to the viewer site
        </Link>
      </section>
    </main>
  );
}
