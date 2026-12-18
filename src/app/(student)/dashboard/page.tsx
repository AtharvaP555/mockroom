import Link from "next/link";

const stats = [
  { label: "Tests completed", value: "—", detail: "Your completed attempts" },
  { label: "Average score", value: "—", detail: "Across all examinations" },
  { label: "Time practiced", value: "—", detail: "Total examination time" },
];

export default function StudentDashboard() {
  return (
    <div className="space-y-12">
      {/* Welcome */}
      <section className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-xs tracking-[0.18em] text-success">
            YOUR WORKSPACE
          </p>

          <h1 className="mt-3 text-4xl font-bold tracking-tight">
            Welcome to your study space.
          </h1>

          <p className="mt-3 max-w-xl text-sm leading-7 text-muted">
            Your preparation, practice tests and examination results will come
            together here. Make every attempt count.
          </p>
        </div>

        <span className="w-fit rounded-full border border-border bg-surface px-3 py-2 font-mono text-[10px] tracking-wider text-muted">
          STUDENT DASHBOARD
        </span>
      </section>

      {/* Statistics */}
      <section className="grid gap-4 sm:grid-cols-3">
        {stats.map((stat) => (
          <article
            key={stat.label}
            className="rounded-2xl border border-border bg-surface p-6"
          >
            <p className="text-sm font-medium text-muted">{stat.label}</p>
            <p className="mt-5 text-4xl font-bold tracking-tight">
              {stat.value}
            </p>
            <p className="mt-2 text-xs text-muted">{stat.detail}</p>
          </article>
        ))}
      </section>

      {/* Available tests */}
      <section id="available-tests">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-[10px] tracking-[0.16em] text-muted">
              YOUR NEXT STEP
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight">
              Available tests
            </h2>
          </div>

          <span className="text-xs text-muted">
            Published examinations will appear here.
          </span>
        </div>

        <div className="mt-5 overflow-hidden rounded-2xl border border-border bg-surface">
          <div className="grid gap-6 p-7 md:grid-cols-[1fr_auto] md:items-center">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary font-mono text-sm font-semibold text-accent">
                01
              </div>

              <div>
                <h3 className="font-semibold">Your next examination awaits.</h3>
                <p className="mt-2 max-w-lg text-sm leading-6 text-muted">
                  Tests shared with you or published by the administrator will
                  be available here, along with their duration and examination
                  details.
                </p>
              </div>
            </div>

            <span className="w-fit rounded-full bg-accent/30 px-4 py-2 font-mono text-[10px] font-medium tracking-wider text-primary">
              AWAITING TESTS
            </span>
          </div>

          <div className="border-t border-border bg-background px-7 py-4">
            <p className="text-xs text-muted">
              No published tests are available yet.
            </p>
          </div>
        </div>
      </section>

      {/* Recent activity and results */}
      <section className="grid gap-5 lg:grid-cols-2">
        <article className="rounded-2xl border border-border bg-surface p-7">
          <p className="font-mono text-[10px] tracking-[0.16em] text-muted">
            RECENT ACTIVITY
          </p>

          <h2 className="mt-3 text-xl font-bold">Your practice history</h2>

          <p className="mt-3 text-sm leading-7 text-muted">
            Once you complete an examination, your attempts will appear here.
            You can revisit your performance and track your preparation.
          </p>

          <div className="mt-7 border-t border-border pt-5">
            <p className="text-xs text-muted">No examination attempts yet.</p>
          </div>
        </article>

        <article className="rounded-2xl bg-primary p-7 text-white">
          <p className="font-mono text-[10px] tracking-[0.16em] text-accent">
            PERFORMANCE
          </p>

          <h2 className="mt-3 text-2xl font-bold">Understand your progress.</h2>

          <p className="mt-3 text-sm leading-7 text-white/65">
            Review your scores, accuracy, question-level performance and time
            spent on each examination.
          </p>

          <Link
            href="/results"
            className="mt-7 inline-flex items-center gap-2 rounded-full bg-accent px-5 py-3 text-sm font-semibold text-primary transition hover:brightness-95"
          >
            View my results <span aria-hidden="true">↗</span>
          </Link>
        </article>
      </section>
    </div>
  );
}
