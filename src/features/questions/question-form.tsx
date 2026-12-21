"use client";

import { useState } from "react";
import { useActionState } from "react";
import { saveQuestionAction, type QuestionActionState } from "./actions";
import type { QuestionWithAnswer } from "./queries";
import type { QuestionOption, QuestionType } from "./validation";

type QuestionFormProps = {
  question?: QuestionWithAnswer;
};

const initialState: QuestionActionState = {};

const optionLabels = ["A", "B", "C", "D", "E", "F", "G", "H"];

function readText(value: unknown): string {
  if (
    typeof value === "object" &&
    value !== null &&
    "text" in value &&
    typeof value.text === "string"
  ) {
    return value.text;
  }

  return "";
}

export default function QuestionForm({ question }: QuestionFormProps) {
  const [state, formAction, isPending] = useActionState(
    saveQuestionAction,
    initialState,
  );

  const [questionType, setQuestionType] = useState<QuestionType>(
    question?.question_type ?? "mcq",
  );

  const [prompt, setPrompt] = useState(readText(question?.prompt));

  const [options, setOptions] = useState<QuestionOption[]>(
    question?.options ?? [
      { id: "A", text: "" },
      { id: "B", text: "" },
      { id: "C", text: "" },
      { id: "D", text: "" },
    ],
  );

  const [mcqAnswer, setMcqAnswer] = useState(
    typeof question?.answer_key === "string" ? question.answer_key : "A",
  );

  const [msqAnswers, setMsqAnswers] = useState<string[]>(
    Array.isArray(question?.answer_key)
      ? question.answer_key.filter(
          (value): value is string => typeof value === "string",
        )
      : [],
  );

  const [natMin, setNatMin] = useState(
    question?.answer_key &&
      typeof question.answer_key === "object" &&
      !Array.isArray(question.answer_key) &&
      typeof question.answer_key.min === "number"
      ? String(question.answer_key.min)
      : "",
  );

  const [natMax, setNatMax] = useState(
    question?.answer_key &&
      typeof question.answer_key === "object" &&
      !Array.isArray(question.answer_key) &&
      typeof question.answer_key.max === "number"
      ? String(question.answer_key.max)
      : "",
  );

  const [explanation, setExplanation] = useState(
    readText(question?.explanation),
  );

  const [active, setActive] = useState(question?.is_active ?? true);

  const [subject, setSubject] = useState(question?.subject ?? "");
  const [topic, setTopic] = useState(question?.topic ?? "");
  const [difficulty, setDifficulty] = useState(question?.difficulty ?? "");
  const [tags, setTags] = useState(question?.tags.join(", ") ?? "");
  const [marks, setMarks] = useState(String(question?.marks ?? 1));
  const [negativeMarks, setNegativeMarks] = useState(
    String(question?.negative_marks ?? 0),
  );

  function addOption() {
    if (options.length >= 8) return;

    const nextId = optionLabels.find(
      (label) => !options.some((option) => option.id === label),
    );

    if (!nextId) return;

    setOptions([...options, { id: nextId, text: "" }]);
  }

  function removeOption(id: string) {
    if (options.length <= 2) return;

    setOptions(options.filter((option) => option.id !== id));
    setMsqAnswers((current) => current.filter((answer) => answer !== id));

    if (mcqAnswer === id) {
      const remaining = options.filter((option) => option.id !== id);
      setMcqAnswer(remaining[0]?.id ?? "");
    }
  }

  function updateOption(id: string, text: string) {
    setOptions((current) =>
      current.map((option) =>
        option.id === id ? { ...option, text } : option,
      ),
    );
  }

  function toggleMsqAnswer(id: string) {
    setMsqAnswers((current) =>
      current.includes(id)
        ? current.filter((answer) => answer !== id)
        : [...current, id],
    );
  }

  const promptJson = JSON.stringify({ text: prompt });
  const optionsJson = JSON.stringify(questionType === "nat" ? [] : options);

  const answerKeyJson = JSON.stringify(
    questionType === "mcq"
      ? mcqAnswer
      : questionType === "msq"
        ? msqAnswers
        : {
            min: natMin.trim() === "" ? null : Number(natMin),
            max: natMax.trim() === "" ? null : Number(natMax),
          },
  );

  const explanationJson = JSON.stringify({ text: explanation });

  return (
    <form action={formAction} className="space-y-8">
      <input type="hidden" name="questionId" value={question?.id ?? ""} />
      <input type="hidden" name="prompt" value={promptJson} />
      <input type="hidden" name="options" value={optionsJson} />
      <input type="hidden" name="answerKey" value={answerKeyJson} />
      <input type="hidden" name="explanation" value={explanationJson} />
      <input type="hidden" name="isActive" value={String(active)} />

      {/* Basic information */}
      <section className="space-y-5">
        <div>
          <h2 className="text-lg font-bold">Question details</h2>
          <p className="mt-1 text-sm text-muted">
            Classify the question and choose its response format.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="subject"
              className="mb-2 block text-sm font-semibold"
            >
              Subject
            </label>
            <input
              id="subject"
              name="subject"
              value={subject}
              onChange={(event) => setSubject(event.target.value)}
              maxLength={120}
              required
              placeholder="e.g. Computer Networks"
              className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
            />
          </div>

          <div>
            <label htmlFor="topic" className="mb-2 block text-sm font-semibold">
              Topic
            </label>
            <input
              id="topic"
              name="topic"
              value={topic}
              onChange={(event) => setTopic(event.target.value)}
              maxLength={160}
              required
              placeholder="e.g. Routing Algorithms"
              className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
            />
          </div>

          <div>
            <label
              htmlFor="questionType"
              className="mb-2 block text-sm font-semibold"
            >
              Question type
            </label>
            <select
              id="questionType"
              value={questionType}
              onChange={(event) =>
                setQuestionType(event.target.value as QuestionType)
              }
              className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
            >
              <option value="mcq">MCQ — Single correct answer</option>
              <option value="msq">MSQ — Multiple correct answers</option>
              <option value="nat">NAT — Numerical answer</option>
            </select>
            <input type="hidden" name="questionType" value={questionType} />
          </div>

          <div>
            <label
              htmlFor="difficulty"
              className="mb-2 block text-sm font-semibold"
            >
              Difficulty
            </label>
            <select
              id="difficulty"
              name="difficulty"
              value={difficulty}
              onChange={(event) => setDifficulty(event.target.value)}
              className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
            >
              <option value="">Not specified</option>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </div>
        </div>
      </section>

      <div className="border-t border-border" />

      {/* Question prompt */}
      <section className="space-y-3">
        <div>
          <h2 className="text-lg font-bold">Question statement</h2>
          <p className="mt-1 text-sm text-muted">Enter the question content.</p>
        </div>

        <textarea
          value={prompt}
          onChange={(event) => setPrompt(event.target.value)}
          required
          rows={5}
          placeholder="Enter the complete question statement..."
          className="w-full resize-y rounded-xl border border-border bg-background px-4 py-3 text-sm leading-7 outline-none focus:border-primary"
        />
      </section>

      {/* MCQ / MSQ options */}
      {questionType !== "nat" && (
        <>
          <div className="border-t border-border" />

          <section className="space-y-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold">Answer options</h2>
                <p className="mt-1 text-sm text-muted">
                  Add between 2 and 8 options.
                </p>
              </div>

              <button
                type="button"
                onClick={addOption}
                disabled={options.length >= 8}
                className="rounded-xl border border-border px-4 py-2 text-sm font-semibold transition hover:border-primary/40 disabled:opacity-40"
              >
                + Add option
              </button>
            </div>

            <div className="space-y-3">
              {options.map((option) => (
                <div key={option.id} className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border bg-surface font-mono text-sm font-semibold">
                    {option.id}
                  </span>

                  <input
                    value={String(option.text ?? "")}
                    onChange={(event) =>
                      updateOption(option.id, event.target.value)
                    }
                    required
                    placeholder={`Option ${option.id}`}
                    className="min-w-0 flex-1 rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
                  />

                  <button
                    type="button"
                    onClick={() => removeOption(option.id)}
                    disabled={options.length <= 2}
                    aria-label={`Remove option ${option.id}`}
                    className="rounded-lg px-3 py-2 text-sm text-muted transition hover:text-red-600 disabled:opacity-30"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-border bg-surface p-5">
              <h3 className="font-semibold">
                {questionType === "mcq" ? "Correct answer" : "Correct answers"}
              </h3>

              <p className="mt-1 text-xs text-muted">
                {questionType === "mcq"
                  ? "Select exactly one correct option."
                  : "Select every correct option."}
              </p>

              {questionType === "mcq" ? (
                <select
                  value={mcqAnswer}
                  onChange={(event) => setMcqAnswer(event.target.value)}
                  className="mt-4 w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
                >
                  {options.map((option) => (
                    <option key={option.id} value={option.id}>
                      Option {option.id}
                    </option>
                  ))}
                </select>
              ) : (
                <div className="mt-4 flex flex-wrap gap-4">
                  {options.map((option) => (
                    <label
                      key={option.id}
                      className="flex items-center gap-2 text-sm"
                    >
                      <input
                        type="checkbox"
                        checked={msqAnswers.includes(option.id)}
                        onChange={() => toggleMsqAnswer(option.id)}
                        className="h-4 w-4 accent-primary"
                      />
                      Option {option.id}
                    </label>
                  ))}
                </div>
              )}
            </div>
          </section>
        </>
      )}

      {/* NAT answer */}
      {questionType === "nat" && (
        <>
          <div className="border-t border-border" />

          <section className="space-y-4">
            <div>
              <h2 className="text-lg font-bold">Accepted numerical range</h2>
              <p className="mt-1 text-sm text-muted">
                Set the inclusive lower and upper accepted values.
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="natMin"
                  className="mb-2 block text-sm font-semibold"
                >
                  Minimum accepted value
                </label>
                <input
                  id="natMin"
                  type="number"
                  step="any"
                  value={natMin}
                  onChange={(event) => setNatMin(event.target.value)}
                  required
                  className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
                />
              </div>

              <div>
                <label
                  htmlFor="natMax"
                  className="mb-2 block text-sm font-semibold"
                >
                  Maximum accepted value
                </label>
                <input
                  id="natMax"
                  type="number"
                  step="any"
                  value={natMax}
                  onChange={(event) => setNatMax(event.target.value)}
                  required
                  className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
                />
              </div>
            </div>
          </section>
        </>
      )}

      <div className="border-t border-border" />

      {/* Explanation */}
      <section className="space-y-3">
        <div>
          <h2 className="text-lg font-bold">Explanation</h2>
          <p className="mt-1 text-sm text-muted">
            Optional explanation shown during result review.
          </p>
        </div>

        <textarea
          value={explanation}
          onChange={(event) => setExplanation(event.target.value)}
          rows={4}
          placeholder="Explain why the selected answer is correct..."
          className="w-full resize-y rounded-xl border border-border bg-background px-4 py-3 text-sm leading-7 outline-none focus:border-primary"
        />
      </section>

      <div className="border-t border-border" />

      {/* Scoring and classification */}
      <section className="space-y-5">
        <h2 className="text-lg font-bold">Scoring and organization</h2>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="marks" className="mb-2 block text-sm font-semibold">
              Marks
            </label>
            <input
              id="marks"
              name="marks"
              type="number"
              min="0.01"
              max="999999.99"
              step="0.01"
              value={marks}
              onChange={(event) => setMarks(event.target.value)}
              required
              className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
            />
          </div>

          <div>
            <label
              htmlFor="negativeMarks"
              className="mb-2 block text-sm font-semibold"
            >
              Negative marks
            </label>
            <input
              id="negativeMarks"
              name="negativeMarks"
              type="number"
              min="0"
              max="999999.99"
              step="0.01"
              value={negativeMarks}
              onChange={(event) => setNegativeMarks(event.target.value)}
              required
              className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="tags" className="mb-2 block text-sm font-semibold">
              Tags
            </label>
            <input
              id="tags"
              name="tags"
              value={tags}
              onChange={(event) => setTags(event.target.value)}
              placeholder="e.g. subnetting, IPv4, numerical"
              className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
            />
            <p className="mt-1 text-xs text-muted">
              Separate multiple tags using commas.
            </p>
          </div>
        </div>

        <label className="flex items-center gap-3 text-sm">
          <input
            type="checkbox"
            checked={active}
            onChange={(event) => setActive(event.target.checked)}
            className="h-4 w-4 accent-primary"
          />
          Question is active and available for new tests
        </label>
      </section>

      {/* Submission */}
      {state.error && (
        <p
          role="alert"
          className="rounded-xl border border-red-500/20 bg-red-500/5 p-4 text-sm text-red-600"
        >
          {state.error}
        </p>
      )}

      {state.success && (
        <p
          role="status"
          className="rounded-xl border border-success/20 bg-success/5 p-4 text-sm text-success"
        >
          {state.success}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6">
        <p className="text-xs text-muted">
          {question
            ? `Editing question ${question.id.slice(0, 8)}`
            : "Creating a new question"}
        </p>

        <button
          type="submit"
          disabled={isPending}
          className="rounded-xl bg-primary px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending
            ? "Saving question..."
            : question
              ? "Save changes"
              : "Create question"}
        </button>
      </div>
    </form>
  );
}
