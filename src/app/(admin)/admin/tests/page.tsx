import Link from "next/link";
import { listTests } from "@/features/tests/queries";

type TestsPageProps = {
  searchParams: Promise<{
    page?: string;
    status?: string;
  }>;
};

function formatStatus(status: string): string {
  return status.charAt(0).toUpperCase() + status.slice(1);
}

function PaginationLink({
  page,
  label,
  disabled,
}: {
  page: number;
  label: string;
  disabled: boolean;
}) {
  return (
    <Link
      href={disabled ? "#" : `/admin/tests?page=${page}`}
      aria-disabled={disabled}
      tabIndex={disabled ? -1 : undefined}
      className={`rounded-lg border border-border px-4 py-2 text-sm font-semibold transition ${
        disabled
          ? "pointer-events-none opacity-40"
          : "hover:border-primary hover:text-primary"
      }`}
    >
      {label}
    </Link>
  );
}

export default async function TestsPage({ searchParams }: TestsPageProps) {
  const params = await searchParams;
  const statusMessage =
    params.status === "created"
      ? "Test created successfully. Its initial draft version is ready."
      : null;
  const requestedPage = Number(params.page ?? "1");
  const result = await listTests(requestedPage);

  const totalPages = Math.max(
    1,
    Math.ceil(result.totalCount / result.pageSize),
  );

  return (
    <div>
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-xs tracking-[0.18em] text-success">
            EXAMINATION MANAGEMENT
          </p>

          <h2 className="mt-3 text-3xl font-bold tracking-tight">
            Test management.
          </h2>

          <p className="mt-2 text-sm leading-6 text-muted">
            Create examinations, assemble questions, manage versions and publish
            tests for students.
          </p>
        </div>

        <Link
          href="/admin/tests/new"
          className="inline-flex w-fit items-center justify-center rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white transition hover:bg-primary/90"
        >
          + Create test
        </Link>
      </div>

      {statusMessage && (
        <div
          role="status"
          className="mt-6 rounded-xl border border-success/20 bg-success/5 px-5 py-4 text-sm font-medium text-success"
        >
          {statusMessage}
        </div>
      )}

      <section className="mt-9 grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-border bg-surface p-5">
          <p className="text-sm font-medium text-muted">Total tests</p>
          <p className="mt-3 text-3xl font-bold tabular-nums">
            {result.totalCount}
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-5">
          <p className="text-sm font-medium text-muted">Showing</p>
          <p className="mt-3 text-3xl font-bold tabular-nums">
            {result.tests.length}
          </p>
          <p className="mt-1 text-xs text-muted">Tests on this page</p>
        </div>
      </section>

      <section className="mt-8 overflow-hidden rounded-2xl border border-border bg-surface">
        <div className="flex flex-col justify-between gap-2 border-b border-border px-6 py-5 sm:flex-row sm:items-center">
          <div>
            <h3 className="font-bold">All tests</h3>
            <p className="mt-1 text-xs text-muted">
              Recently updated tests appear first.
            </p>
          </div>

          <span className="font-mono text-xs text-muted">
            PAGE {result.page} / {totalPages}
          </span>
        </div>

        {result.tests.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="text-lg font-semibold">No tests created yet.</p>
            <p className="mt-2 text-sm text-muted">
              Create your first test to start assembling an examination.
            </p>
            <Link
              href="/admin/tests/new"
              className="mt-6 inline-flex rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white transition hover:bg-primary/90"
            >
              Create first test
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-200 text-left">
              <thead className="border-b border-border bg-background text-xs text-muted">
                <tr>
                  <th className="px-6 py-4 font-semibold">Test</th>
                  <th className="px-4 py-4 font-semibold">Status</th>
                  <th className="px-4 py-4 font-semibold">Visibility</th>
                  <th className="px-4 py-4 font-semibold">Duration</th>
                  <th className="px-4 py-4 font-semibold">Versions</th>
                  <th className="px-6 py-4 text-right font-semibold">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-border">
                {result.tests.map((test) => {
                  const currentVersion = test.versions.find(
                    (version) => version.id === test.published_version_id,
                  );

                  return (
                    <tr
                      key={test.id}
                      className="transition hover:bg-background/60"
                    >
                      <td className="max-w-80 px-6 py-4">
                        <p className="text-sm font-semibold">{test.title}</p>
                        <p className="mt-1 line-clamp-2 text-xs leading-5 text-muted">
                          {test.description || "No description provided."}
                        </p>
                        <p className="mt-1 font-mono text-[10px] text-muted">
                          {test.id.slice(0, 8)}
                        </p>
                      </td>

                      <td className="px-4 py-4">
                        <span
                          className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                            test.status === "published"
                              ? "bg-success/10 text-success"
                              : test.status === "archived"
                                ? "bg-background text-muted"
                                : "bg-accent/15 text-primary"
                          }`}
                        >
                          {formatStatus(test.status)}
                        </span>
                      </td>

                      <td className="px-4 py-4 text-sm capitalize text-muted">
                        {test.visibility}
                      </td>

                      <td className="px-4 py-4 text-sm tabular-nums text-muted">
                        {test.duration_minutes} min
                      </td>

                      <td className="px-4 py-4">
                        <p className="text-sm font-semibold tabular-nums">
                          {test.versions.length}
                        </p>
                        {currentVersion && (
                          <p className="mt-1 text-xs text-muted">
                            Published v{currentVersion.version_number}
                          </p>
                        )}
                      </td>

                      <td className="px-6 py-4 text-right">
                        <Link
                          href={`/admin/tests/${test.id}/edit`}
                          className="text-sm font-semibold text-primary transition hover:underline"
                        >
                          Manage
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {result.tests.length > 0 && (
          <div className="flex items-center justify-between border-t border-border px-6 py-4">
            <p className="text-xs text-muted">
              {Math.min(
                (result.page - 1) * result.pageSize + 1,
                result.totalCount,
              )}
              {" – "}
              {Math.min(result.page * result.pageSize, result.totalCount)}
              {" of "}
              {result.totalCount}
            </p>

            <div className="flex gap-2">
              <PaginationLink
                page={result.page - 1}
                label="Previous"
                disabled={result.page <= 1}
              />
              <PaginationLink
                page={result.page + 1}
                label="Next"
                disabled={result.page >= totalPages}
              />
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
