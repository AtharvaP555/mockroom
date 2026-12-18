import Link from "next/link";

export default function ResultsPage() {
  return (
    <div>
      <section className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-xs tracking-[0.18em] text-success">
            PERFORMANCE
          </p>

          <h1 className="mt-3 text-4xl font-bold tracking-tight">
            Your results.
          </h1>

          <p className="mt-3 max-w-xl text-sm leading-7 text-muted">
            Review your examination history, understand your performance and
            identify opportunities to improve.
          </p>
        </div>

        <span className="w-fit rounded-full border border-border bg-surface px-3 py-2 font-mono text-[10px] tracking-wider text-muted">
          RESULTS OVERVIEW
        </span>
      </section>

      <section className="mt-10 grid gap-4 sm:grid-cols-3">
        {[
          ["Completed attempts", "—"],
          ["Average score", "—"],
          ["Overall accuracy", "—"],
        ].map(([label, value]) => (
          <article
            key={label}
            className="rounded-2xl border border-border bg-surface p-6"
          >
            <p className="text-sm font-medium text-muted">{label}</p>
            <p className="mt-5 text-4xl font-bold tracking-tight">{value}</p>
          </article>
        ))}
      </section>

      <section className="mt-10">
        <div>
          <p className="font-mono text-[10px] tracking-[0.16em] text-muted">
            ATTEMPT HISTORY
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight">
            Your examinations
          </h2>
        </div>

        <div className="mt-5 rounded-2xl border border-border bg-surface p-8 text-center sm:p-14">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-xl font-bold text-accent">
            —
          </div>

          <h3 className="mt-6 text-xl font-bold">
            No examination attempts yet.
          </h3>

          <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-muted">
            Once you complete a test, your results will appear here. You will be
            able to review scores, accuracy, question-wise performance and
            explanations.
          </p>

          <Link
            href="/dashboard#available-tests"
            className="mt-7 inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 font-semibold text-primary transition hover:brightness-95"
          >
            Explore available tests
            <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
