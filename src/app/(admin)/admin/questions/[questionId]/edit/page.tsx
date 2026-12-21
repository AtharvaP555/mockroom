import Link from "next/link";
import { notFound } from "next/navigation";
import QuestionForm from "@/features/questions/question-form";
import { getQuestionForEdit } from "@/features/questions/queries";

type EditQuestionPageProps = {
  params: Promise<{
    questionId: string;
  }>;
};

export default async function EditQuestionPage({
  params,
}: EditQuestionPageProps) {
  const { questionId } = await params;

  const question = await getQuestionForEdit(questionId);

  if (!question) {
    notFound();
  }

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
          Edit question.
        </h1>

        <p className="mt-2 text-sm leading-6 text-muted">
          Update the question, scoring, correct answer or explanation.
        </p>
      </div>

      <div className="rounded-2xl border border-border bg-surface p-6 sm:p-8">
        <QuestionForm question={question} />
      </div>
    </div>
  );
}
