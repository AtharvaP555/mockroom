import Link from "next/link";
import QuestionForm from "@/features/questions/question-form";

export default function NewQuestionPage() {
  return (
    <div>
      <div className="mb-8">
        <Link
          href="/admin/questions"
          className="text-sm font-medium text-muted transition hover:text-primary"
        >
          ← Back to question bank
        </Link>

        <p className="mt-7 font-mono text-xs tracking-[0.18em] text-success">
          CONTENT MANAGEMENT
        </p>

        <h1 className="mt-3 text-3xl font-bold tracking-tight">
          Create a question.
        </h1>

        <p className="mt-2 text-sm leading-6 text-muted">
          Add a reusable question to your bank. Choose its type, configure the
          correct answer and define its scoring.
        </p>
      </div>

      <div className="rounded-2xl border border-border bg-surface p-6 sm:p-8">
        <QuestionForm />
      </div>
    </div>
  );
}
