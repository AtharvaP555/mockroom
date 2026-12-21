import Link from "next/link";
import { notFound } from "next/navigation";
import { getTestForManagement } from "@/features/tests/queries";
import type { JsonObject, JsonValue } from "@/features/questions/validation";
import AddQuestionForm from "@/features/tests/add-question-form";
import TestMetadataForm from "@/features/tests/test-metadata-form";
import TestWorkflowActions from "@/features/tests/test-workflow-actions";

type EditTestPageProps = {
  params: Promise<{
    testId: string;
  }>;
  searchParams: Promise<{
    version?: string;
    status?: string;
  }>;
};

function getContentText(content: JsonObject | JsonValue[]): string {
  if (!Array.isArray(content) && typeof content.text === "string") {
    return content.text;
  }

  return JSON.stringify(content);
}

function formatQuestionType(type: string): string {
  return type.toUpperCase();
}

export default async function EditTestPage({
  params,
  searchParams,
}: EditTestPageProps) {
  const { testId } = await params;
  const query = await searchParams;
  const statusMessage =
    query.status === "question-added"
      ? "Question added to the draft version successfully."
      : query.status === "updated"
        ? "Test metadata updated successfully."
        : query.status === "published"
          ? "Test version published successfully."
          : query.status === "revision-created"
            ? "New draft revision created successfully."
            : null;

  const data = await getTestForManagement(testId, query.version);

  if (!data) {
    notFound();
  }

  const { test, versions, selectedVersion, snapshots, availableQuestions } =
    data;

  const isEditable =
    selectedVersion.published_at === null && test.status !== "archived";
  const questionCount = snapshots.length;

  const totalMarks = snapshots.reduce(
    (total, snapshot) => total + Number(snapshot.marks),
    0,
  );
  const canPublish = isEditable && questionCount > 0;

  const canCreateRevision =
    test.status === "published" &&
    selectedVersion.id === test.published_version_id;

  return (
    <div>
      <Link
        href="/admin/tests"
        className="text-sm font-semibold text-muted transition hover:text-primary"
      >
        ← Back to tests
      </Link>

      <div className="mt-7 flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
        <div>
          <p className="font-mono text-xs tracking-[0.18em] text-success">
            EXAMINATION MANAGEMENT
          </p>

          <h2 className="mt-3 text-3xl font-bold tracking-tight">
            {test.title}
          </h2>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
            {test.description || "No description provided."}
          </p>

          <p className="mt-3 font-mono text-[10px] text-muted">
            TEST ID: {test.id}
          </p>
        </div>

        <span
          className={`w-fit rounded-full px-3 py-2 text-xs font-semibold ${
            test.status === "published"
              ? "bg-success/10 text-success"
              : test.status === "archived"
                ? "bg-background text-muted"
                : "bg-accent/15 text-primary"
          }`}
        >
          {test.status.toUpperCase()}
        </span>
      </div>

      {statusMessage && (
        <div
          role="status"
          className="mt-6 rounded-xl border border-success/20 bg-success/5 px-5 py-4 text-sm font-medium text-success"
        >
          {statusMessage}
        </div>
      )}

      <section className="mt-8 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-border bg-surface p-5">
          <p className="text-sm text-muted">Duration</p>
          <p className="mt-3 text-2xl font-bold tabular-nums">
            {selectedVersion.duration_minutes} min
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-5">
          <p className="text-sm text-muted">Questions</p>
          <p className="mt-3 text-2xl font-bold tabular-nums">
            {questionCount}
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-5">
          <p className="text-sm text-muted">Total marks</p>
          <p className="mt-3 text-2xl font-bold tabular-nums">{totalMarks}</p>
        </div>
      </section>

      <section className="mt-8 rounded-2xl border border-border bg-surface p-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <p className="font-mono text-[10px] tracking-[0.16em] text-muted">
              VERSION CONTROL
            </p>
            <h3 className="mt-2 text-lg font-bold">Test versions</h3>
            <p className="mt-1 text-sm text-muted">
              Select a version to inspect its examination content.
            </p>
          </div>

          {isEditable && (
            <span className="w-fit rounded-full bg-accent/15 px-3 py-2 text-xs font-semibold text-primary">
              Editable draft
            </span>
          )}
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          {versions.map((version) => {
            const isSelected = version.id === selectedVersion.id;

            return (
              <Link
                key={version.id}
                href={`/admin/tests/${test.id}/edit?version=${version.id}`}
                className={`rounded-xl border px-4 py-3 transition ${
                  isSelected
                    ? "border-primary bg-primary text-white"
                    : "border-border bg-background hover:border-primary/50"
                }`}
              >
                <p className="text-sm font-semibold">
                  Version {version.version_number}
                </p>

                <p
                  className={`mt-1 text-xs ${
                    isSelected ? "text-white/70" : "text-muted"
                  }`}
                >
                  {version.published_at ? "Published" : "Draft"}
                </p>
              </Link>
            );
          })}
        </div>
      </section>
      {isEditable && (
        <section className="mt-8 rounded-2xl border border-border bg-surface p-6 sm:p-8">
          <div className="mb-7">
            <p className="font-mono text-[10px] tracking-[0.16em] text-muted">
              TEST CONFIGURATION
            </p>
            <h3 className="mt-2 text-lg font-bold">Edit test metadata</h3>
            <p className="mt-1 text-sm text-muted">
              Changes apply to this draft version. Published content remains
              unchanged.
            </p>
          </div>

          <TestMetadataForm
            testId={test.id}
            versionId={selectedVersion.id}
            title={selectedVersion.title}
            description={selectedVersion.description}
            instructions={getContentText(selectedVersion.instructions)}
            durationMinutes={selectedVersion.duration_minutes}
            visibility={test.visibility}
            settings={selectedVersion.settings}
          />
        </section>
      )}

      <section className="mt-8 overflow-hidden rounded-2xl border border-border bg-surface">
        <div className="border-b border-border px-6 py-5">
          <p className="font-mono text-[10px] tracking-[0.16em] text-muted">
            EXAMINATION CONTENT
          </p>

          <h3 className="mt-2 text-lg font-bold">
            Questions in Version {selectedVersion.version_number}
          </h3>

          <p className="mt-1 text-sm text-muted">
            These are the question snapshots stored in this version.
          </p>
        </div>

        {snapshots.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="font-semibold">No questions added yet.</p>

            <p className="mt-2 text-sm text-muted">
              This version is currently empty.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {snapshots.map((snapshot) => (
              <div
                key={snapshot.id}
                className="flex flex-col gap-4 px-6 py-5 sm:flex-row sm:items-start"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-background font-mono text-sm font-bold">
                  {snapshot.position}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium leading-6">
                    {getContentText(snapshot.prompt)}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-2">
                    <span className="rounded-md border border-border px-2 py-1 font-mono text-[10px] font-semibold">
                      {formatQuestionType(snapshot.question_type)}
                    </span>

                    {snapshot.section_name && (
                      <span className="rounded-md bg-background px-2 py-1 text-[10px] text-muted">
                        {snapshot.section_name}
                      </span>
                    )}

                    <span className="rounded-md bg-background px-2 py-1 text-[10px] text-muted">
                      {snapshot.marks} marks
                    </span>

                    <span className="rounded-md bg-background px-2 py-1 text-[10px] text-muted">
                      {snapshot.negative_marks} negative
                    </span>
                  </div>

                  <p className="mt-2 font-mono text-[10px] text-muted">
                    SOURCE: {snapshot.source_question_id.slice(0, 8)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <TestWorkflowActions
        testId={test.id}
        versionId={selectedVersion.id}
        canPublish={canPublish}
        canCreateRevision={canCreateRevision}
      />

      {isEditable && (
        <section className="mt-8 overflow-hidden rounded-2xl border border-border bg-surface">
          <div className="border-b border-border px-6 py-5">
            <p className="font-mono text-[10px] tracking-[0.16em] text-muted">
              QUESTION BANK
            </p>

            <h3 className="mt-2 text-lg font-bold">Available questions</h3>

            <p className="mt-1 text-sm text-muted">
              Active questions that can be added to this draft version.
            </p>
          </div>

          {availableQuestions.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="font-semibold">
                No additional questions available.
              </p>

              <p className="mt-2 text-sm text-muted">
                Create or activate questions in the Question Bank first.
              </p>

              <Link
                href="/admin/questions"
                className="mt-5 inline-flex rounded-xl border border-border px-4 py-2 text-sm font-semibold transition hover:border-primary hover:text-primary"
              >
                Open Question Bank
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {availableQuestions.map((question) => (
                <div
                  key={question.id}
                  className="flex flex-col justify-between gap-4 px-6 py-5 lg:flex-row lg:items-center"
                >
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-sm font-medium leading-6">
                      {getContentText(question.prompt)}
                    </p>

                    <div className="mt-2 flex flex-wrap gap-2 text-xs text-muted">
                      <span>{question.subject}</span>
                      <span>·</span>
                      <span>{question.topic}</span>
                      <span>·</span>
                      <span>{question.question_type.toUpperCase()}</span>
                      <span>·</span>
                      <span>{question.marks} marks</span>
                    </div>

                    <p className="mt-2 font-mono text-[10px] text-muted">
                      {question.id.slice(0, 8)}
                    </p>
                  </div>

                  <AddQuestionForm
                    testId={test.id}
                    versionId={selectedVersion.id}
                    questionId={question.id}
                  />
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {test.status === "archived" && (
        <div className="mt-8 rounded-xl border border-border bg-background px-5 py-4 text-sm text-muted">
          This test is archived. Its published versions are preserved and cannot
          be modified.
        </div>
      )}
    </div>
  );
}
