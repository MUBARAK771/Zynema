"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Clapperboard, Film, LayoutDashboard, LogOut, Upload } from "lucide-react";

const navigation = [
  { href: "/filmmaker/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/filmmaker/upload", label: "Upload video", icon: Upload },
];

export default function FilmmakerShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAuthPage =
    pathname === "/filmmaker/access" ||
    pathname === "/filmmaker/login" ||
    pathname === "/filmmaker/signup";

  if (isAuthPage) return children;

  async function logout() {
    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "same-origin",
      });
      if (!response.ok) throw new Error("The filmmaker session could not be cleared.");
      window.location.assign("/filmmaker/login");
    } catch (error) {
      console.error("Filmmaker logout failed.", error);
    }
  }

  return (
    <div className="flex min-h-screen bg-[#0b0c0e] text-zinc-100">
      <aside className="hidden w-64 shrink-0 flex-col border-r border-[#242529] bg-[#15171a] px-4 py-6 md:flex">
        <Link href="/filmmaker/dashboard" className="mb-9 flex items-center gap-3 px-2">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#ff3d00]/15 text-[#ff765c]">
            <Clapperboard size={21} />
          </span>
          <span>
            <span className="block font-bold text-white">Zythea</span>
            <span className="block text-xs text-zinc-500">Filmmaker Studio</span>
          </span>
        </Link>
        <nav aria-label="Filmmaker navigation" className="space-y-1">
          {navigation.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || (href !== "/filmmaker/dashboard" && pathname.startsWith(href));
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm ${
                  active
                    ? "bg-[#ff3d00] font-semibold text-white"
                    : "text-zinc-400 hover:bg-white/5 hover:text-white"
                }`}
              >
                <Icon size={18} />
                {label}
              </Link>
            );
          })}
          <Link
            href="/"
            className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-zinc-400 hover:bg-white/5 hover:text-white"
          >
            <Film size={18} />
            Viewer site
          </Link>
        </nav>
        <button
          type="button"
          onClick={() => void logout()}
          className="mt-auto flex items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm text-zinc-400 hover:bg-white/5 hover:text-white"
        >
          <LogOut size={18} />
          Sign out
        </button>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center border-b border-[#242529] bg-[#101215] px-4 md:hidden">
          <Link href="/filmmaker/dashboard" className="flex items-center gap-2 font-semibold text-white">
            <Clapperboard size={19} className="text-[#ff765c]" />
            Filmmaker Studio
          </Link>
          <button type="button" onClick={() => void logout()} className="ml-auto text-sm text-zinc-400">
            Sign out
          </button>
        </header>
        <main className="min-w-0 flex-1 overflow-y-auto pb-6">{children}</main>
        <nav
          aria-label="Mobile filmmaker navigation"
          className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-3 border-t border-[#2b2d31] bg-[#15171a]/95 backdrop-blur md:hidden"
        >
          {navigation.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={`flex flex-col items-center gap-1 py-2 text-[10px] ${
                pathname === href || pathname.startsWith(`${href}/`)
                  ? "text-[#ff765c]"
                  : "text-zinc-400"
              }`}
            >
              <Icon size={19} />
              {label}
            </Link>
          ))}
          <Link href="/" className="flex flex-col items-center gap-1 py-2 text-[10px] text-zinc-400">
            <Film size={19} />
            Viewer site
          </Link>
        </nav>
      </div>
    </div>
  );
}
