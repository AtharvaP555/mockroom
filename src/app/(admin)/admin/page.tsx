const stats = [
  { label: "Total tests", value: "—", note: "Published and drafts" },
  { label: "Question bank", value: "—", note: "Available questions" },
  { label: "Student attempts", value: "—", note: "Across all tests" },
  { label: "Active students", value: "—", note: "Registered accounts" },
];

export default function AdminDashboard() {
  return (
    <div>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-xs tracking-[0.18em] text-success">
            OVERVIEW
          </p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight">
            Welcome to the control room.
          </h2>
          <p className="mt-2 text-sm leading-6 text-muted">
            Manage your tests, questions and examination platform from here.
          </p>
        </div>

        <span className="w-fit rounded-full border border-border bg-surface px-3 py-2 font-mono text-[10px] tracking-wider text-muted">
          DASHBOARD PREVIEW
        </span>
      </div>

      <section className="mt-10 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <article
            key={stat.label}
            className="rounded-2xl border border-border bg-surface p-6"
          >
            <p className="text-sm font-medium text-muted">{stat.label}</p>
            <p className="mt-5 text-4xl font-bold tracking-tight">
              {stat.value}
            </p>
            <p className="mt-2 text-xs text-muted">{stat.note}</p>
          </article>
        ))}
      </section>

      <section className="mt-8 grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <div className="rounded-2xl border border-border bg-surface p-7">
          <p className="font-mono text-[10px] tracking-[0.16em] text-muted">
            PLATFORM MANAGEMENT
          </p>

          <h3 className="mt-3 text-xl font-bold">Your workspace</h3>

          <p className="mt-2 max-w-lg text-sm leading-6 text-muted">
            Your administrative tools will appear here. You will be able to
            create tests, maintain a reusable question bank and monitor student
            performance.
          </p>

          <div className="mt-7 grid gap-3 sm:grid-cols-2">
            {[
              ["Question bank", "Create and organize questions"],
              ["Test management", "Build and publish examinations"],
              ["Student management", "Manage student accounts"],
              ["Analytics", "Review examination performance"],
            ].map(([title, description]) => (
              <div
                key={title}
                className="rounded-xl border border-border bg-background p-4"
              >
                <p className="font-semibold">{title}</p>
                <p className="mt-1 text-xs leading-5 text-muted">
                  {description}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl bg-primary p-7 text-white">
          <p className="font-mono text-[10px] tracking-[0.16em] text-accent">
            MOCKROOM / ADMIN
          </p>

          <h3 className="mt-5 text-2xl font-bold leading-tight">
            Built for structured examination management.
          </h3>

          <p className="mt-4 text-sm leading-7 text-white/65">
            Create reliable assessments, organize your question bank and
            understand how students perform across examinations.
          </p>

          <div className="mt-8 border-t border-white/15 pt-5">
            <p className="font-mono text-[10px] tracking-wider text-white/45">
              CURRENT STATUS
            </p>
            <p className="mt-2 text-sm font-semibold text-accent">
              Foundation under development
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
