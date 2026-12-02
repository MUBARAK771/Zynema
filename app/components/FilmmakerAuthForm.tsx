"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, Clapperboard, Eye, EyeOff } from "lucide-react";
import { useRouter } from "next/navigation";

export default function FilmmakerAuthForm({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const isSignup = mode === "signup";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const passwordStrength = [
    password.length >= 8,
    /[A-Z]/.test(password),
    /[0-9]/.test(password),
    /[^A-Za-z0-9]/.test(password),
  ].filter(Boolean).length;
  const strengthLabel = ["", "Weak", "Fair", "Good", "Strong"][passwordStrength];
  const strengthColor = ["bg-zinc-800", "bg-red-500", "bg-amber-500", "bg-lime-500", "bg-emerald-500"][
    passwordStrength
  ];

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

    if (isSignup && password !== confirmPassword) {
      setError("Your passwords do not match.");
      return;
    }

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
        setConfirmPassword("");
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
              <span className="block font-bold tracking-tight text-white">Zynema</span>
              <span className="block text-xs text-zinc-500">Filmmaker Studio</span>
            </span>
          </div>

          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#ff7043]">
            {isSignup ? "Join the community" : "Good to see you again"}
          </p>
          <h1 className="mt-2 text-3xl font-semibold leading-tight tracking-[-0.035em] text-white sm:text-[2.1rem]">
            {isSignup ? "Create your filmmaker account" : "Welcome back, filmmaker"}
          </h1>
          <p className="mt-2 text-sm leading-6 text-zinc-400">
            {isSignup
              ? "Start sharing your work with people who love great stories."
              : "Sign in to pick up where your next story begins."}
          </p>

          <form onSubmit={submit} className="mt-7 space-y-4">
            {isSignup ? (
              <label className="block text-xs font-medium text-zinc-300">
                Full name or filmmaker name
                <input
                  type="text"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  maxLength={80}
                  autoComplete="name"
                  placeholder="e.g. Alex Rivera"
                  required
                  className="mt-2 min-h-11 w-full rounded-lg border border-[#333338] bg-[#101012] px-3 py-2.5 text-sm text-white outline-none transition placeholder:text-zinc-600 hover:border-[#48484d] focus:border-[#ff7043] focus:ring-2 focus:ring-orange-500/15"
                />
              </label>
            ) : null}
            <label className="block text-xs font-medium text-zinc-300">
              Email address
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
                  autoComplete={isSignup ? "new-password" : "current-password"}
                  placeholder={isSignup ? "Create a password" : "Your password"}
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
              {isSignup ? (
                <span className="mt-2 block">
                  <span className="flex items-center justify-between text-[11px] text-zinc-500">
                    <span>Use at least 8 characters</span>
                    <span className={passwordStrength >= 3 ? "text-emerald-400" : "text-zinc-500"}>
                      {password ? strengthLabel : ""}
                    </span>
                  </span>
                  <span className="mt-1.5 flex gap-1">
                    {Array.from({ length: 4 }, (_, index) => (
                      <span
                        key={index}
                        className={`h-1 flex-1 rounded-full ${
                          index < passwordStrength ? strengthColor : "bg-zinc-800"
                        }`}
                      />
                    ))}
                  </span>
                </span>
              ) : null}
            </label>

            {isSignup ? (
              <label className="block text-xs font-medium text-zinc-300">
                Confirm password
                <span className="relative mt-2 block">
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    maxLength={128}
                    autoComplete="new-password"
                    placeholder="Enter your password again"
                    required
                    className="min-h-11 w-full rounded-lg border border-[#333338] bg-[#101012] px-3 py-2.5 pr-11 text-sm text-white outline-none transition placeholder:text-zinc-600 hover:border-[#48484d] focus:border-[#ff7043] focus:ring-2 focus:ring-orange-500/15"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((shown) => !shown)}
                    aria-label={showConfirmPassword ? "Hide confirmation password" : "Show confirmation password"}
                    className="absolute inset-y-0 right-0 inline-flex w-11 items-center justify-center text-zinc-500 transition hover:text-white"
                  >
                    {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </span>
              </label>
            ) : null}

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
              className="group flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#ff5722] px-5 py-3 text-sm font-bold text-black transition hover:bg-[#ff7043] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-300 disabled:cursor-wait disabled:opacity-60"
            >
              {busy
                ? isSignup ? "Creating account…" : "Signing in…"
                : isSignup ? "Create account" : "Sign in"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-zinc-400">
            {isSignup ? "Already have an account?" : "New to Zynema?"}{" "}
            <Link
              href={isSignup ? "/filmmaker/login" : "/filmmaker/signup"}
              className="font-semibold text-[#ff7043] underline-offset-4 hover:underline"
            >
              {isSignup ? "Sign in" : "Create an account"}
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
