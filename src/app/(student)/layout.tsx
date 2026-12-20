import Link from "next/link";
import type { ReactNode } from "react";
import { requireRole } from "@/lib/auth/guards";
import LogoutButton from "@/features/auth/logout-button";

export default async function StudentLayout({
  children,
}: {
  children: ReactNode;
}) {
  await requireRole("student");
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="sticky top-0 z-20 border-b border-border bg-surface">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between px-6 py-4 lg:px-10">
          <Link href="/" className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-lg font-bold text-accent">
              m.
            </span>

            <span className="text-xl font-bold tracking-tight">
              mockroom<span className="text-muted">.</span>
            </span>
          </Link>

          <nav className="flex items-center gap-6">
            <Link
              href="/dashboard"
              className="text-sm font-semibold text-primary transition hover:text-muted"
            >
              Dashboard
            </Link>

            <Link
              href="/dashboard#available-tests"
              className="hidden text-sm font-medium text-muted transition hover:text-primary sm:block"
            >
              Practice tests
            </Link>

            <Link
              href="/results"
              className="text-sm font-medium text-muted transition hover:text-primary"
            >
              My results
            </Link>
          </nav>

          <div className="flex items-center gap-3">
            <span className="hidden rounded-full border border-border bg-background px-3 py-2 font-mono text-[9px] tracking-wider text-muted md:block">
              STUDENT WORKSPACE
            </span>

            <LogoutButton className="rounded-xl border border-border px-3 py-2 text-sm font-semibold text-muted transition hover:border-primary/40 hover:text-primary" />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-6 py-10 lg:px-10 lg:py-12">
        {children}
      </main>

      <footer className="border-t border-border bg-surface px-6 py-5 text-center">
        <p className="font-mono text-[10px] tracking-wider text-muted">
          MOCKROOM · A SPACE FOR SERIOUS PRACTICE.
        </p>
      </footer>
    </div>
  );
}
