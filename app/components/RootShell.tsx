"use client";

import { usePathname } from "next/navigation";
import Header from "@/app/components/Header";
import Sidebar from "@/app/components/sidebar";
import AuthGate from "@/app/components/AuthGate";
import DashboardWelcome from "@/app/components/DashboardWelcome";

export default function RootShell({
  children,
  loginUrl,
}: {
  children: React.ReactNode;
  loginUrl: string;
}) {
  const pathname = usePathname();

  if (pathname.startsWith("/filmmaker")) {
    return children;
  }

  return (
    <AuthGate loginUrl={loginUrl}>
      <div className="flex h-screen overflow-hidden">
        <Sidebar loginUrl={loginUrl} />
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <Header />
          <DashboardWelcome />
          <main className="flex-1 overflow-y-auto pb-20 scrollbar-none md:pb-0">{children}</main>
        </div>
      </div>
    </AuthGate>
  );
}
