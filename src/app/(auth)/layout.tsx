import Link from "next/link";
import type { ReactNode } from "react";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-screen flex-col bg-background">
      <header className="mx-auto flex w-full max-w-7xl items-center justify-between px-6 py-6 lg:px-10">
        <Link href="/" className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-lg font-bold text-accent">
            m.
          </span>

          <span className="text-xl font-bold tracking-tight text-foreground">
            mockroom<span className="text-muted">.</span>
          </span>
        </Link>

        <Link
          href="/"
          className="text-sm font-medium text-muted transition hover:text-primary"
        >
          Back to home <span aria-hidden="true">↗</span>
        </Link>
      </header>

      <section className="flex flex-1 items-center justify-center px-6 py-12">
        {children}
      </section>

      <footer className="py-6 text-center">
        <p className="font-mono text-[10px] tracking-wider text-muted">
          A SPACE FOR SERIOUS PRACTICE.
        </p>
      </footer>
    </main>
  );
}
