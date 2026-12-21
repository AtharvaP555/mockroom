import Link from "next/link";
import { listQuestions } from "@/features/questions/queries";
import type { QuestionRecord } from "@/features/questions/queries";

type QuestionsPageProps = {
  searchParams: Promise<{
    page?: string;
    status?: string;
  }>;
};

function getPromptText(prompt: QuestionRecord["prompt"]): string {
  if (!Array.isArray(prompt) && typeof prompt.text === "string") {
    return prompt.text;
  }

  return JSON.stringify(prompt);
}

function formatQuestionType(type: string): string {
  switch (type) {
    case "mcq":
      return "MCQ";
    case "msq":
      return "MSQ";
    case "nat":
      return "NAT";
    default:
      return type.toUpperCase();
  }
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
      href={disabled ? "#" : `/admin/questions?page=${page}`}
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

export default async function QuestionsPage({
  searchParams,
}: QuestionsPageProps) {
  const params = await searchParams;

  const statusMessage =
    params.status === "created"
      ? "Question created successfully."
      : params.status === "updated"
        ? "Question updated successfully."
        : null;

  const requestedPage = Number(params.page ?? "1");

  const result = await listQuestions(requestedPage);

  const totalPages = Math.max(
    1,
    Math.ceil(result.totalCount / result.pageSize),
  );

  const questions = result.questions;

  return (
    <div>
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-xs tracking-[0.18em] text-success">
            CONTENT MANAGEMENT
          </p>

          <h2 className="mt-3 text-3xl font-bold tracking-tight">
            Question bank.
          </h2>

          <p className="mt-2 text-sm leading-6 text-muted">
            Create, organize and maintain reusable examination questions.
          </p>
        </div>

        <Link
          href="/admin/questions/new"
          className="inline-flex w-fit items-center justify-center rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white transition hover:bg-primary/90"
        >
          + Create question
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
          <p className="text-sm font-medium text-muted">Total questions</p>
          <p className="mt-3 text-3xl font-bold tabular-nums">
            {result.totalCount}
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-5">
          <p className="text-sm font-medium text-muted">Showing</p>
          <p className="mt-3 text-3xl font-bold tabular-nums">
            {questions.length}
          </p>
          <p className="mt-1 text-xs text-muted">Questions on this page</p>
        </div>
      </section>

      <section className="mt-8 overflow-hidden rounded-2xl border border-border bg-surface">
        <div className="flex flex-col justify-between gap-2 border-b border-border px-6 py-5 sm:flex-row sm:items-center">
          <div>
            <h3 className="font-bold">All questions</h3>
            <p className="mt-1 text-xs text-muted">
              Recently updated questions appear first.
            </p>
          </div>

          <span className="font-mono text-xs text-muted">
            PAGE {result.page} / {totalPages}
          </span>
        </div>

        {questions.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="text-lg font-semibold">No questions found.</p>
            <p className="mt-2 text-sm text-muted">
              Create your first reusable question to get started.
            </p>
            <Link
              href="/admin/questions/new"
              className="mt-6 inline-flex rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white transition hover:bg-primary/90"
            >
              Create first question
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-212.5 text-left">
              <thead className="border-b border-border bg-background text-xs text-muted">
                <tr>
                  <th className="px-6 py-4 font-semibold">Question</th>
                  <th className="px-4 py-4 font-semibold">Type</th>
                  <th className="px-4 py-4 font-semibold">Subject / Topic</th>
                  <th className="px-4 py-4 font-semibold">Difficulty</th>
                  <th className="px-4 py-4 font-semibold">Marks</th>
                  <th className="px-4 py-4 font-semibold">Status</th>
                  <th className="px-6 py-4 text-right font-semibold">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-border">
                {questions.map((question) => (
                  <tr
                    key={question.id}
                    className="transition hover:bg-background/60"
                  >
                    <td className="	max-w-75 px-6 py-4">
                      <p className="line-clamp-2 text-sm font-medium">
                        {getPromptText(question.prompt)}
                      </p>
                      <p className="mt-1 font-mono text-[10px] text-muted">
                        {question.id.slice(0, 8)}
                      </p>
                    </td>

                    <td className="px-4 py-4">
                      <span className="rounded-md border border-border bg-background px-2 py-1 font-mono text-[10px] font-semibold">
                        {formatQuestionType(question.question_type)}
                      </span>
                    </td>

                    <td className="px-4 py-4">
                      <p className="text-sm font-medium">{question.subject}</p>
                      <p className="mt-1 text-xs text-muted">
                        {question.topic}
                      </p>
                    </td>

                    <td className="px-4 py-4 text-sm capitalize text-muted">
                      {question.difficulty ?? "—"}
                    </td>

                    <td className="px-4 py-4">
                      <p className="text-sm font-semibold tabular-nums">
                        {question.marks}
                      </p>
                      <p className="mt-1 text-xs text-muted tabular-nums">
                        −{question.negative_marks} negative
                      </p>
                    </td>

                    <td className="px-4 py-4">
                      <span
                        className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                          question.is_active
                            ? "bg-success/10 text-success"
                            : "bg-background text-muted"
                        }`}
                      >
                        {question.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>

                    <td className="px-6 py-4 text-right">
                      <Link
                        href={`/admin/questions/${question.id}/edit`}
                        className="text-sm font-semibold text-primary transition hover:underline"
                      >
                        Edit
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {questions.length > 0 && (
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
