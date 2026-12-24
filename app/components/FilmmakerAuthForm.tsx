"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { ArrowLeft, Clapperboard, Eye, EyeOff } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";

export default function FilmmakerAuthForm({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isSignup = mode === "signup";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const urlMessage =
    searchParams.get("confirmed") === "1"
      ? "Email confirmed. Sign in to open your filmmaker dashboard."
      : null;
  const urlError =
    searchParams.get("account") === "regular"
      ? "This viewer account does not have filmmaker access yet. Enable access using this same account."
      : null;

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

      const action = isSignup ? "Filmmaker setup" : "Sign-in";
      if (!response.ok) {
        throw new Error(
          result?.error || `${action} failed (HTTP ${response.status}). Please try again later.`,
        );
      }
      if (!result) {
        throw new Error(`${action} returned an invalid response. Please try again later.`);
      }

      if (isSignup) {
        setMessage(result.message || "Filmmaker application submitted. It is pending review.");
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
    <main className="relative isolate flex min-h-svh items-center justify-center overflow-hidden bg-[#070707] px-4 py-8 text-zinc-100 sm:px-6 sm:py-12">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at 70% 42%, rgba(255, 87, 34, 0.11), transparent 38%), radial-gradient(ellipse at 20% 90%, rgba(255, 87, 34, 0.05), transparent 32%)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-[-190px] top-1/2 hidden aspect-square w-[560px] -translate-y-1/2 items-center justify-center md:flex"
      >
        <div className="absolute inset-0 rounded-full border border-orange-500/10" />
        <div className="absolute inset-[8%] rounded-full border border-white/[0.06]" />
        <div className="absolute inset-[16%] rounded-full border border-white/[0.05]" />
        <span className="select-none text-[360px] font-black italic leading-none text-white/[0.025]">Z</span>
      </div>

      <section className="relative z-10 w-full max-w-[520px] overflow-hidden rounded-[24px] border border-white/10 bg-[#0c0c0e]/95 p-6 shadow-[0_28px_100px_rgba(0,0,0,0.65)] sm:p-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-20 h-52 w-52 rounded-full bg-orange-500/[0.07] blur-3xl"
        />
        <div className="relative">
          <Link
            href="/filmmaker/access"
            className="inline-flex items-center gap-2 text-sm text-zinc-400 transition hover:text-white"
          >
            <ArrowLeft size={15} />
            Back
          </Link>

          <div className="mb-8 mt-6 flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#ff5722] text-black shadow-[0_0_24px_rgba(255,87,34,0.2)]">
              <Clapperboard size={19} />
            </span>
            <span>
              <span className="block font-bold tracking-tight text-white">Zythea</span>
              <span className="block text-xs text-zinc-500">Filmmaker Studio</span>
            </span>
          </div>

          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#ff7043]">
            {isSignup ? "Join the community" : "Good to see you again"}
          </p>
          <h1 className="mt-2 text-3xl font-semibold leading-tight tracking-[-0.035em] text-white sm:text-[2.1rem]">
            {isSignup ? "Connect your Zythea account" : "Welcome back, filmmaker"}
          </h1>
          <p className="mt-2 text-sm leading-6 text-zinc-400">
            {isSignup
              ? "Use the same account you already use to watch on Zythea. Your filmmaker application will be reviewed before access is granted."
              : "Sign in to pick up where your next story begins."}
          </p>

          <form onSubmit={submit} className="mt-7 space-y-4">
            {isSignup ? (
              <label className="block text-xs font-medium text-zinc-300">
                Filmmaker name
                <input
                  type="text"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  maxLength={80}
                  autoComplete="name"
                  placeholder="Your filmmaker name"
                  required
                  className="mt-2 min-h-11 w-full rounded-lg border border-[#333338] bg-[#101012] px-3 py-2.5 text-sm text-white outline-none transition placeholder:text-zinc-600 hover:border-[#48484d] focus:border-[#ff7043] focus:ring-2 focus:ring-orange-500/15"
                />
              </label>
            ) : null}
            <label className="block text-xs font-medium text-zinc-300">
              {isSignup ? "Zythea viewer account email" : "Email address"}
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                maxLength={254}
                autoComplete="email"
                placeholder="you@example.com"
                required
                className="mt-2 min-h-11 w-full rounded-lg border border-[#333338] bg-[#101012] px-3 py-2.5 text-sm text-white outline-none transition placeholder:text-zinc-600 hover:border-[#48484d] focus:border-[#ff7043] focus:ring-2 focus:ring-orange-500/15"
              />
            </label>
            <label className="block text-xs font-medium text-zinc-300">
              Password
              <span className="relative mt-2 block">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  minLength={8}
                  maxLength={128}
                  autoComplete="current-password"
                  placeholder={isSignup ? "Your Zythea password" : "Your password"}
                  required
                  className="min-h-11 w-full rounded-lg border border-[#333338] bg-[#101012] px-3 py-2.5 pr-11 text-sm text-white outline-none transition placeholder:text-zinc-600 hover:border-[#48484d] focus:border-[#ff7043] focus:ring-2 focus:ring-orange-500/15"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((shown) => !shown)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-0 inline-flex w-11 items-center justify-center text-zinc-500 transition hover:text-white"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </span>
            </label>

            {error || urlError ? (
              <p role="alert" className="rounded-lg border border-red-900/60 bg-red-950/30 p-3 text-sm text-red-200">
                {error || urlError}
              </p>
            ) : null}
            {message || urlMessage ? (
              <p role="status" className="rounded-lg border border-emerald-900/60 bg-emerald-950/30 p-3 text-sm text-emerald-200">
                {message || urlMessage}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={busy}
              className="group flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#ff5722] px-5 py-3 text-sm font-bold text-black transition hover:bg-[#ff7043] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-300 disabled:cursor-wait disabled:opacity-60"
            >
              {busy
                ? isSignup ? "Submitting application…" : "Signing in…"
                : isSignup ? "Apply for filmmaker access" : "Sign in"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-zinc-400">
            {isSignup ? "Already have a Zythea viewer account?" : "Need filmmaker access?"}{" "}
            <Link
              href={isSignup ? "/filmmaker/login" : "/filmmaker/signup"}
              className="font-semibold text-[#ff7043] underline-offset-4 hover:underline"
            >
              {isSignup ? "Sign in" : "Enable access"}
            </Link>
          </p>
          <Link href="/" className="mt-5 block text-center text-xs text-zinc-500 transition hover:text-zinc-300">
            Return to the viewer site
          </Link>
        </div>
      </section>
    </main>
  );
}
