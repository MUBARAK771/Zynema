import Link from "next/link";
import { ArrowRight, ArrowUpRight, Clapperboard, CircleDot, Clock3 } from "lucide-react";

const benefits = [
  { icon: ArrowUpRight, label: "Upload and share your films" },
  { icon: CircleDot, label: "Reach viewers who love new stories" },
  { icon: Clock3, label: "Build your filmmaker presence" },
];

export default function FilmmakerAccessPage() {
  return (
    <main className="min-h-svh bg-[#070707] p-3 text-white sm:p-5">
      <section className="relative isolate mx-auto flex min-h-[calc(100svh-1.5rem)] max-w-[1440px] overflow-hidden rounded-[26px] border border-white/10 bg-[#090909] sm:min-h-[calc(100svh-2.5rem)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse at 76% 50%, rgba(255, 87, 34, 0.13), transparent 36%), linear-gradient(115deg, transparent 48%, rgba(255,255,255,0.015) 100%)",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-[7%] top-1/2 hidden aspect-square w-[min(42vw,540px)] -translate-y-1/2 items-center justify-center md:flex"
        >
          <div className="absolute inset-0 rounded-full border border-orange-500/10" />
          <div className="absolute inset-[8%] rounded-full border border-white/[0.07]" />
          <div className="absolute inset-[16%] rounded-full border border-white/[0.06]" />
          <span className="select-none text-[min(30vw,390px)] font-black italic leading-none text-white/[0.025]">
            Z
          </span>
        </div>

        <div className="relative z-10 flex w-full flex-col justify-center px-6 py-12 sm:px-12 lg:px-[10%]">
          <div className="mb-12 inline-flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#ff5722] text-black shadow-[0_0_28px_rgba(255,87,34,0.24)]">
              <Clapperboard size={21} />
            </span>
            <span>
              <span className="block text-lg font-bold tracking-tight">Zythea</span>
              <span className="block text-xs text-zinc-500">Filmmaker Studio</span>
            </span>
          </div>

          <div className="max-w-[620px]">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#ff7043]">
              A home for independent film
            </p>
            <h1 className="mt-4 max-w-[590px] text-4xl font-semibold leading-[1.08] tracking-[-0.045em] sm:text-5xl lg:text-6xl">
              Your films deserve a screen.
            </h1>
            <p className="mt-5 max-w-[510px] text-base leading-7 text-zinc-400 sm:text-lg">
              Use your existing Zythea viewer account to unlock filmmaker tools. Your films, profile, and viewing account stay connected.
            </p>

            <ul className="mt-7 space-y-3">
              {benefits.map(({ icon: Icon, label }) => (
                <li key={label} className="flex items-center gap-3 text-sm text-zinc-200 sm:text-base">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-orange-500/20 bg-orange-500/[0.07] text-[#ff7043]">
                    <Icon size={16} />
                  </span>
                  {label}
                </li>
              ))}
            </ul>

            <div className="mt-8 max-w-[540px]">
              <Link
                href="/filmmaker/signup"
                className="group flex min-h-[52px] items-center justify-center gap-3 rounded-xl bg-[#ff5722] px-5 py-3 text-center text-sm font-bold text-black transition hover:bg-[#ff7043] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-300 sm:text-base"
              >
                Enable filmmaker access
                <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
              </Link>
              <p className="mt-4 text-center text-sm text-zinc-400">
                Already enabled filmmaker access?{" "}
                <Link
                  href="/filmmaker/login"
                  className="font-semibold text-[#ff7043] underline-offset-4 hover:underline"
                >
                  Sign in
                </Link>
              </p>
            </div>
          </div>

          <div aria-hidden="true" className="mt-9 flex items-center justify-center gap-2 sm:justify-start sm:pl-2">
            <span className="h-1.5 w-6 rounded-full bg-[#ff5722]" />
            <span className="h-1.5 w-1.5 rounded-full bg-zinc-700" />
            <span className="h-1.5 w-1.5 rounded-full bg-zinc-700" />
          </div>
        </div>
      </section>
    </main>
  );
}
