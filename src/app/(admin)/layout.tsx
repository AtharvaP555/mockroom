import Link from "next/link";
import type { ReactNode } from "react";
import { requireRole } from "@/lib/auth/guards";
import LogoutButton from "@/features/auth/logout-button";

export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  await requireRole("admin");

  return (
    <div className="min-h-screen bg-background lg:grid lg:grid-cols-[250px_minmax(0,1fr)]">
      <aside className="flex flex-col bg-primary px-5 py-6 text-white lg:min-h-screen">
        <Link href="/" className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-lg font-bold text-primary">
            m.
          </span>
          <span className="text-xl font-bold tracking-tight">
            mockroom<span className="text-white/50">.</span>
          </span>
        </Link>

        <div className="mt-10">
          <p className="font-mono text-[10px] tracking-[0.18em] text-white/45">
            WORKSPACE
          </p>
          <p className="mt-2 text-sm font-semibold">Administration</p>
        </div>

        <nav className="mt-7 flex gap-2 overflow-x-auto lg:flex-col">
          <Link
            href="/admin"
            className="rounded-xl bg-white/10 px-4 py-3 text-sm font-semibold text-accent"
          >
            Overview
          </Link>

          <Link
            href="/admin/questions"
            className="rounded-xl px-4 py-3 text-sm font-medium text-white/70 transition hover:bg-white/10 hover:text-white"
          >
            Question bank
          </Link>

          <Link
            href="/admin/tests"
            className="rounded-xl px-4 py-3 text-sm font-medium text-white/70 transition hover:bg-white/10 hover:text-white"
          >
            Test management
          </Link>
        </nav>

        <div className="mt-auto hidden border-t border-white/10 pt-6 lg:block">
          <p className="font-mono text-[10px] tracking-wider text-white/45">
            MOCKROOM
          </p>
          <p className="mt-2 text-xs text-white/65">Platform administration</p>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="flex items-center justify-between border-b border-border bg-surface px-6 py-5 lg:px-10">
          <div>
            <p className="font-mono text-[10px] tracking-[0.16em] text-muted">
              MOCKROOM / ADMINISTRATION
            </p>
            <h1 className="mt-1 text-xl font-bold tracking-tight">
              Control room
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <span className="rounded-full border border-border bg-background px-3 py-2 font-mono text-[9px] tracking-wider text-muted">
              ADMIN WORKSPACE
            </span>

            <LogoutButton className="rounded-xl border border-border px-3 py-2 text-sm font-semibold text-muted transition hover:border-primary/40 hover:text-primary" />
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl p-6 lg:p-10">{children}</main>
      </div>
    </div>
  );
}
