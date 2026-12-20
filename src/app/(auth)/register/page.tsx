import Link from "next/link";
import RegisterForm from "@/features/auth/register-form";

export default function RegisterPage() {
  return (
    <div className="w-full max-w-md">
      <div className="mb-8">
        <p className="font-mono text-xs font-medium tracking-[0.18em] text-success">
          GET STARTED
        </p>

        <h1 className="mt-4 text-4xl font-bold tracking-tight">
          Create your account.
        </h1>

        <p className="mt-3 leading-7 text-muted">
          Join Mockroom and build a more structured approach to your exam
          preparation.
        </p>
      </div>

      <div className="rounded-2xl border border-border bg-surface p-7 shadow-sm">
        <RegisterForm />
      </div>

      <p className="mt-7 text-center text-sm text-muted">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-semibold text-primary underline-offset-4 hover:underline"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
