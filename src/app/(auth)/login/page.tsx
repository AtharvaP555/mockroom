import Link from "next/link";

export default function LoginPage() {
  return (
    <div className="w-full max-w-md">
      <div className="mb-8">
        <p className="font-mono text-xs font-medium tracking-[0.18em] text-success">
          WELCOME BACK
        </p>

        <h1 className="mt-4 text-4xl font-bold tracking-tight">
          Sign in to Mockroom.
        </h1>

        <p className="mt-3 leading-7 text-muted">
          Your preparation continues here. Sign in to access your dashboard and
          practice tests.
        </p>
      </div>

      <div className="rounded-2xl border border-border bg-surface p-7 shadow-sm">
        <div className="space-y-5">
          <div>
            <label htmlFor="email" className="mb-2 block text-sm font-semibold">
              Email address
            </label>

            <input
              id="email"
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
              className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none transition placeholder:text-muted/60 focus:border-primary"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-2 block text-sm font-semibold"
            >
              Password
            </label>

            <input
              id="password"
              type="password"
              placeholder="Enter your password"
              autoComplete="current-password"
              className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none transition placeholder:text-muted/60 focus:border-primary"
            />
          </div>

          <button
            type="button"
            disabled
            className="w-full cursor-not-allowed rounded-xl bg-primary px-5 py-3.5 text-sm font-semibold text-white opacity-60"
          >
            Sign in
          </button>

          <p className="text-center text-xs leading-5 text-muted">
            Authentication will be enabled after Supabase integration.
          </p>
        </div>
      </div>

      <p className="mt-7 text-center text-sm text-muted">
        Don&apos;t have an account?{" "}
        <Link
          href="/register"
          className="font-semibold text-primary underline-offset-4 hover:underline"
        >
          Create one
        </Link>
      </p>
    </div>
  );
}
