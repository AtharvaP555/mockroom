import Link from "next/link";
import TestCreateForm from "@/features/tests/test-create-form";

export default function NewTestPage() {
  return (
    <div>
      <div className="mb-8">
        <Link
          href="/admin/tests"
          className="text-sm font-semibold text-muted transition hover:text-primary"
        >
          ← Back to tests
        </Link>

        <p className="mt-7 font-mono text-xs tracking-[0.18em] text-success">
          EXAMINATION MANAGEMENT
        </p>

        <h2 className="mt-3 text-3xl font-bold tracking-tight">
          Create a test.
        </h2>

        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
          Configure the examination details. You can add questions, create
          revisions and publish the test after creation.
        </p>
      </div>

      <TestCreateForm />
    </div>
  );
}
