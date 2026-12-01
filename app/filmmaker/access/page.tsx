import Link from "next/link";
import { Clapperboard } from "lucide-react";

export default function FilmmakerAccessPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#0b0c0e] px-4 py-10 text-zinc-100">
      <section className="w-full max-w-md rounded-2xl border border-[#292b30] bg-[#15171a] p-6 shadow-2xl sm:p-8">
        <div className="mb-7 inline-flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#ff3d00]/15 text-[#ff765c]">
            <Clapperboard size={23} />
          </span>
          <span>
            <span className="block font-bold text-white">Zynema</span>
            <span className="block text-xs text-zinc-500">Filmmaker Studio</span>
          </span>
        </div>

        <h1 className="text-2xl font-bold text-white">Welcome to Filmmaker Studio</h1>
        <p className="mt-2 text-sm leading-6 text-zinc-400">
          Sign in to manage your films, or create an account to get started.
        </p>

        <div className="mt-6 grid gap-3">
          <Link
            href="/filmmaker/login"
            className="rounded-lg bg-[#f04427] px-5 py-3 text-center text-sm font-semibold text-white hover:bg-[#ff6040]"
          >
            Sign in
          </Link>
          <Link
            href="/filmmaker/signup"
            className="rounded-lg border border-[#34363a] px-5 py-3 text-center text-sm font-semibold text-zinc-200 hover:bg-white/5"
          >
            Create filmmaker account
          </Link>
        </div>

        <Link href="/" className="mt-6 block text-center text-xs text-zinc-500 hover:text-zinc-300">
          Return to the viewer site
        </Link>
      </section>
    </main>
  );
}
