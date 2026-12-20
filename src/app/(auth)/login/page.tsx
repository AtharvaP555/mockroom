import Link from "next/link";
import LoginForm from "@/features/auth/login-form";

type LoginPageProps = {
  searchParams: Promise<{
    error?: string;
  }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { error } = await searchParams;

  const callbackError =
    error === "confirmation-failed"
      ? "Your email confirmation link is invalid or has expired. Please try registering again."
      : error === "account-unavailable"
        ? "Your account could not be verified. Please contact an administrator."
        : null;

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
          {callbackError && (
            <p role="alert" className="text-sm leading-6 text-red-600">
              {callbackError}
            </p>
          )}

          <LoginForm />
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
