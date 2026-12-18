const features = [
  {
    number: "01",
    title: "Exam-like experience",
    description:
      "Practice in a structured computer-based environment with timed tests, question navigation and clear response controls.",
  },
  {
    number: "02",
    title: "Understand every attempt",
    description:
      "Review your answers, examine explanations and identify the topics that need more attention.",
  },
  {
    number: "03",
    title: "Practice with purpose",
    description:
      "Access curated tests and structured question sets designed around your examination preparation.",
  },
];

const questions = [
  "The time complexity of binary search on a sorted array is:",
  "O(n)",
  "O(log n)",
  "O(n log n)",
  "O(1)",
];

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden bg-background text-foreground">
      {/* Navigation */}
      <header className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6 lg:px-10">
        <a href="#" className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-lg font-bold text-accent">
            m.
          </span>
          <span className="text-xl font-bold tracking-tight">
            mockroom<span className="text-muted">.</span>
          </span>
        </a>

        <nav className="hidden items-center gap-9 text-sm font-medium text-muted md:flex">
          <a href="#platform" className="transition hover:text-primary">
            Platform
          </a>
          <a href="#features" className="transition hover:text-primary">
            Features
          </a>
          <a href="#how-it-works" className="transition hover:text-primary">
            How it works
          </a>
        </nav>

        <a
          href="#how-it-works"
          className="rounded-full bg-primary px-5 py-3 text-sm font-semibold text-white transition hover:bg-primary/90"
        >
          Explore Mockroom <span aria-hidden="true">↗</span>
        </a>
      </header>

      {/* Hero */}
      <section
        id="platform"
        className="mx-auto grid max-w-7xl items-center gap-14 px-6 pb-24 pt-16 lg:grid-cols-2 lg:px-10 lg:pb-32 lg:pt-24"
      >
        <div>
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-border bg-surface px-4 py-2">
            <span className="h-2 w-2 rounded-full bg-success" />
            <span className="font-mono text-[10px] font-medium tracking-[0.16em] text-muted">
              A BETTER WAY TO PRACTICE
            </span>
          </div>

          <h1 className="max-w-2xl text-5xl font-bold leading-[1.08] tracking-tight sm:text-6xl lg:text-7xl">
            Practice with purpose.
            <span className="mt-2 block text-muted">
              Perform with confidence.
            </span>
          </h1>

          <p className="mt-8 max-w-xl text-lg leading-8 text-muted">
            A focused computer-based testing environment built for serious exam
            preparation. Take structured tests, track your progress and make
            every attempt count.
          </p>

          <div className="mt-10 flex flex-wrap items-center gap-4">
            <a
              href="#features"
              className="inline-flex items-center gap-3 rounded-full bg-accent px-7 py-4 font-semibold text-accent-foreground transition hover:brightness-95"
            >
              Discover the platform
              <span aria-hidden="true">↗</span>
            </a>

            <a
              href="#how-it-works"
              className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-7 py-4 font-semibold transition hover:border-primary/40"
            >
              See how it works
              <span aria-hidden="true">↓</span>
            </a>
          </div>

          <div className="mt-14 flex flex-wrap gap-x-9 gap-y-5 border-t border-border pt-7">
            <div>
              <p className="text-sm font-semibold">Timed examinations</p>
              <p className="mt-1 text-xs text-muted">Structured practice</p>
            </div>
            <div>
              <p className="text-sm font-semibold">Detailed review</p>
              <p className="mt-1 text-xs text-muted">Learn from attempts</p>
            </div>
            <div>
              <p className="text-sm font-semibold">Progress tracking</p>
              <p className="mt-1 text-xs text-muted">Measure improvement</p>
            </div>
          </div>
        </div>

        {/* Examination interface preview */}
        <div className="relative mx-auto w-full max-w-xl" id="how-it-works">
          <div className="absolute -right-12 -top-12 h-52 w-52 rounded-full bg-accent/30 blur-3xl" />
          <div className="absolute -bottom-12 -left-12 h-52 w-52 rounded-full bg-primary/10 blur-3xl" />

          <div className="relative overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl shadow-primary/10">
            <div className="flex items-center justify-between border-b border-border bg-primary px-6 py-5 text-white">
              <div>
                <p className="font-mono text-[10px] tracking-[0.16em] text-white/60">
                  MOCKROOM / EXAM PREVIEW
                </p>
                <p className="mt-1 font-semibold">Computer Science Mock Test</p>
              </div>
              <div className="rounded-lg bg-white/10 px-3 py-2 text-right">
                <p className="font-mono text-[9px] text-white/60">TIME LEFT</p>
                <p className="font-mono text-lg font-medium text-accent">
                  02:14:38
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-[1fr_150px]">
              <div className="p-6 sm:p-7">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs text-muted">
                    QUESTION 04 / 30
                  </span>
                  <span className="rounded-md bg-success/10 px-2 py-1 text-[10px] font-semibold text-success">
                    +2 MARKS
                  </span>
                </div>

                <h3 className="mt-7 text-lg font-semibold leading-7">
                  {questions[0]}
                </h3>

                <div className="mt-6 space-y-3">
                  {questions.slice(1).map((question, index) => (
                    <div
                      key={question}
                      className={`flex items-center gap-3 rounded-xl border p-4 text-sm ${
                        index === 1
                          ? "border-primary bg-primary/5 font-semibold text-primary"
                          : "border-border text-muted"
                      }`}
                    >
                      <span className="flex h-6 w-6 items-center justify-center rounded-full border border-current font-mono text-[10px]">
                        {String.fromCharCode(65 + index)}
                      </span>
                      {question}
                    </div>
                  ))}
                </div>

                <div className="mt-8 flex items-center justify-between border-t border-border pt-5">
                  <span className="text-xs text-muted">Previous question</span>
                  <span className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white">
                    Save &amp; Next →
                  </span>
                </div>
              </div>

              <aside className="border-t border-border bg-surface-muted p-5 sm:border-l sm:border-t-0">
                <p className="font-mono text-[10px] font-semibold tracking-wider text-muted">
                  QUESTION PALETTE
                </p>
                <div className="mt-5 grid grid-cols-5 gap-2 sm:grid-cols-3">
                  {Array.from({ length: 15 }, (_, index) => (
                    <span
                      key={index}
                      className={`flex h-8 items-center justify-center rounded-md font-mono text-[11px] ${
                        index === 3
                          ? "bg-primary text-white"
                          : index === 1 || index === 5
                            ? "bg-success text-white"
                            : "border border-border bg-white text-muted"
                      }`}
                    >
                      {String(index + 1).padStart(2, "0")}
                    </span>
                  ))}
                </div>

                <div className="mt-7 space-y-3">
                  <p className="font-mono text-[10px] tracking-wider text-muted">
                    LEGEND
                  </p>
                  <p className="text-[10px] text-muted">● Answered</p>
                  <p className="text-[10px] text-muted">○ Not answered</p>
                  <p className="text-[10px] font-semibold text-primary">
                    ● Current question
                  </p>
                </div>
              </aside>
            </div>

            <div className="border-t border-border px-6 py-3 text-center">
              <p className="font-mono text-[9px] tracking-wider text-muted">
                STATIC INTERFACE PREVIEW · NOT AN ACTIVE EXAM
              </p>
            </div>
          </div>

          <div className="absolute -bottom-5 -right-3 hidden rounded-xl border border-border bg-surface px-5 py-3 shadow-lg sm:block">
            <p className="font-mono text-[10px] tracking-wider text-muted">
              BUILT FOR FOCUSED PRACTICE
            </p>
            <p className="mt-1 text-sm font-semibold">Every attempt matters.</p>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="bg-primary py-24 text-white">
        <div className="mx-auto max-w-7xl px-6 lg:px-10">
          <div className="max-w-2xl">
            <p className="font-mono text-xs tracking-[0.2em] text-accent">
              THE MOCKROOM APPROACH
            </p>
            <h2 className="mt-5 text-4xl font-bold tracking-tight sm:text-5xl">
              More than just another practice test.
            </h2>
            <p className="mt-5 leading-7 text-white/65">
              Effective preparation needs more than questions and answers. It
              needs a reliable environment to practise, evaluate and improve.
            </p>
          </div>

          <div className="mt-16 grid gap-5 md:grid-cols-3">
            {features.map((feature) => (
              <article
                key={feature.number}
                className="rounded-2xl border border-white/15 bg-white/[0.04] p-7 transition hover:-translate-y-1 hover:bg-white/[0.07]"
              >
                <p className="font-mono text-sm text-accent">
                  {feature.number}
                </p>
                <h3 className="mt-9 text-xl font-semibold">{feature.title}</h3>
                <p className="mt-4 text-sm leading-7 text-white/60">
                  {feature.description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-background">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-6 py-8 sm:flex-row sm:items-center sm:justify-between lg:px-10">
          <p className="text-sm font-bold tracking-tight">
            mockroom<span className="text-muted">.</span>
          </p>
          <p className="font-mono text-[10px] tracking-wider text-muted">
            A SPACE FOR SERIOUS PRACTICE.
          </p>
          <p className="text-xs text-muted">© 2026 Mockroom</p>
        </div>
      </footer>
    </main>
  );
}
