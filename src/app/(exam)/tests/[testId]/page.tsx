export default async function ExamPage({
  params,
}: PageProps<"/tests/[testId]">) {
  const { testId } = await params;

  return (
    <div className="min-h-screen">
      {/* Examination header */}
      <header className="sticky top-0 z-20 border-b border-border bg-primary px-6 py-4 text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-5">
          <div>
            <p className="font-mono text-[10px] tracking-[0.16em] text-white/50">
              MOCKROOM / EXAMINATION
            </p>
            <h1 className="mt-1 font-semibold">
              Computer Science Practice Test
            </h1>
          </div>

          <div className="rounded-xl border border-white/15 bg-white/10 px-5 py-2 text-center">
            <p className="font-mono text-[9px] tracking-wider text-white/50">
              TIMER PREVIEW
            </p>
            <p className="font-mono text-xl font-semibold text-accent">
              02:59:59
            </p>
          </div>

          <div className="hidden text-right sm:block">
            <p className="font-mono text-[9px] tracking-wider text-white/50">
              TEST REFERENCE
            </p>
            <p className="mt-1 font-mono text-xs">{testId}</p>
          </div>
        </div>
      </header>

      {/* Examination information */}
      <div className="border-b border-border bg-surface px-6 py-3">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <p className="text-xs font-medium text-muted">
            Section 1 · Computer Science
          </p>
          <p className="font-mono text-[10px] text-muted">1 / 30 QUESTIONS</p>
        </div>
      </div>

      {/* Main examination workspace */}
      <main className="mx-auto grid max-w-7xl gap-6 px-6 py-8 lg:grid-cols-[minmax(0,1fr)_290px]">
        {/* Question area */}
        <section className="rounded-2xl border border-border bg-surface">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-6 py-5">
            <div>
              <p className="font-mono text-[10px] tracking-[0.16em] text-muted">
                QUESTION 01
              </p>
              <p className="mt-1 text-sm font-semibold">
                Multiple Choice Question
              </p>
            </div>

            <div className="flex gap-2">
              <span className="rounded-lg bg-success/10 px-3 py-2 text-xs font-semibold text-success">
                +2 Marks
              </span>
              <span className="rounded-lg bg-danger/10 px-3 py-2 text-xs font-semibold text-danger">
                -0.66 Negative
              </span>
            </div>
          </div>

          <div className="p-6 sm:p-9">
            <h2 className="max-w-3xl text-lg font-semibold leading-8">
              What is the time complexity of searching for an element in a
              sorted array using binary search?
            </h2>

            <p className="mt-2 text-xs text-muted">
              Select one correct option.
            </p>

            <div className="mt-8 space-y-3">
              {["O(n)", "O(log n)", "O(n log n)", "O(1)"].map(
                (option, index) => (
                  <div
                    key={option}
                    className="flex items-center gap-4 rounded-xl border border-border p-4"
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-border font-mono text-xs font-semibold text-muted">
                      {String.fromCharCode(65 + index)}
                    </span>

                    <span className="text-sm font-medium">{option}</span>
                  </div>
                ),
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-background px-6 py-5">
            <span className="text-xs text-muted">No response selected</span>

            <div className="flex gap-3">
              <span className="rounded-lg border border-border bg-surface px-4 py-3 text-xs font-semibold text-muted">
                Mark for review
              </span>
              <span className="rounded-lg bg-primary px-5 py-3 text-xs font-semibold text-white">
                Save &amp; Next →
              </span>
            </div>
          </div>
        </section>

        {/* Question palette */}
        <aside className="h-fit rounded-2xl border border-border bg-surface p-6">
          <p className="font-mono text-[10px] font-semibold tracking-[0.16em] text-muted">
            QUESTION PALETTE
          </p>

          <p className="mt-2 text-sm font-semibold">All questions</p>

          <div className="mt-6 grid grid-cols-5 gap-3">
            {Array.from({ length: 30 }, (_, index) => (
              <span
                key={index}
                className={`flex h-10 items-center justify-center rounded-lg font-mono text-xs ${
                  index === 0
                    ? "bg-primary text-white"
                    : "border border-border bg-background text-muted"
                }`}
              >
                {String(index + 1).padStart(2, "0")}
              </span>
            ))}
          </div>

          <div className="mt-7 space-y-3 border-t border-border pt-5">
            <p className="font-mono text-[10px] tracking-wider text-muted">
              LEGEND
            </p>

            <p className="flex items-center gap-3 text-xs text-muted">
              <span className="h-3 w-3 rounded-sm bg-success" />
              Answered
            </p>
            <p className="flex items-center gap-3 text-xs text-muted">
              <span className="h-3 w-3 rounded-sm border border-border bg-background" />
              Not answered
            </p>
            <p className="flex items-center gap-3 text-xs text-muted">
              <span className="h-3 w-3 rounded-sm bg-primary" />
              Current question
            </p>
            <p className="flex items-center gap-3 text-xs text-muted">
              <span className="h-3 w-3 rounded-sm bg-accent" />
              Marked for review
            </p>
          </div>

          <button
            type="button"
            disabled
            className="mt-7 w-full cursor-not-allowed rounded-xl bg-danger px-4 py-3 text-sm font-semibold text-white opacity-60"
          >
            Submit examination
          </button>
        </aside>
      </main>

      <footer className="px-6 pb-5 text-center">
        <p className="font-mono text-[9px] tracking-wider text-muted">
          STATIC INTERFACE PREVIEW · EXAMINATION ENGINE NOT YET ACTIVE
        </p>
      </footer>
    </div>
  );
}
