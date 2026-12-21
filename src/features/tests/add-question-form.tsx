"use client";

import { useActionState } from "react";
import { addQuestionToTestVersionAction } from "./actions";

type AddQuestionFormProps = {
  testId: string;
  versionId: string;
  questionId: string;
};

export default function AddQuestionForm({
  testId,
  versionId,
  questionId,
}: AddQuestionFormProps) {
  const [state, formAction, isPending] = useActionState(
    addQuestionToTestVersionAction,
    {},
  );

  return (
    <form action={formAction} className="flex flex-col gap-2 sm:items-end">
      <input type="hidden" name="testId" value={testId} />
      <input type="hidden" name="versionId" value={versionId} />
      <input type="hidden" name="questionId" value={questionId} />

      <input
        type="text"
        name="sectionName"
        maxLength={120}
        placeholder="Section (optional)"
        aria-label="Question section name"
        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs outline-none transition placeholder:text-muted/60 focus:border-primary sm:w-44"
      />

      <button
        type="submit"
        disabled={isPending}
        className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPending ? "Adding..." : "+ Add to draft"}
      </button>

      {state.error && (
        <p role="alert" className="max-w-60 text-right text-xs text-danger">
          {state.error}
        </p>
      )}
    </form>
  );
}
