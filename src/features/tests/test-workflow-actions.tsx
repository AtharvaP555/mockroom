"use client";

import { useActionState } from "react";
import { publishTestVersionAction, createTestRevisionAction } from "./actions";

type TestWorkflowActionsProps = {
  testId: string;
  versionId: string;
  canPublish: boolean;
  canCreateRevision: boolean;
};

export default function TestWorkflowActions({
  testId,
  versionId,
  canPublish,
  canCreateRevision,
}: TestWorkflowActionsProps) {
  const [publishState, publishAction, isPublishing] = useActionState(
    publishTestVersionAction,
    {},
  );

  const [revisionState, revisionAction, isCreatingRevision] = useActionState(
    createTestRevisionAction,
    {},
  );

  if (!canPublish && !canCreateRevision) {
    return null;
  }

  return (
    <section className="mt-8 rounded-2xl border border-border bg-surface p-6">
      <p className="font-mono text-[10px] tracking-[0.16em] text-muted">
        VERSION WORKFLOWS
      </p>

      <h3 className="mt-2 text-lg font-bold">Publication and revisions</h3>

      <p className="mt-1 text-sm leading-6 text-muted">
        Publish a validated draft or create a new revision from the currently
        published version.
      </p>

      {canPublish && (
        <form action={publishAction} className="mt-6">
          <input type="hidden" name="testId" value={testId} />
          <input type="hidden" name="versionId" value={versionId} />

          {publishState.error && (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-danger/20 bg-danger/5 px-4 py-3 text-sm text-danger"
            >
              {publishState.error}
            </div>
          )}

          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-semibold">Publish this version</p>
              <p className="mt-1 text-xs leading-5 text-muted">
                Students will receive this version according to the test&apos;s
                visibility settings.
              </p>
            </div>

            <button
              type="submit"
              disabled={isPublishing}
              className="shrink-0 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isPublishing ? "Publishing..." : "Publish version"}
            </button>
          </div>
        </form>
      )}

      {canCreateRevision && (
        <form
          action={revisionAction}
          className={`${canPublish ? "mt-6 border-t border-border pt-6" : "mt-6"}`}
        >
          <input type="hidden" name="testId" value={testId} />

          {revisionState.error && (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-danger/20 bg-danger/5 px-4 py-3 text-sm text-danger"
            >
              {revisionState.error}
            </div>
          )}

          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-semibold">Create a new revision</p>
              <p className="mt-1 text-xs leading-5 text-muted">
                Creates a separate draft by copying the currently published
                version, including its question snapshots and protected answers.
              </p>
            </div>

            <button
              type="submit"
              disabled={isCreatingRevision}
              className="shrink-0 rounded-xl border border-border px-5 py-3 text-sm font-semibold transition hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isCreatingRevision ? "Creating revision..." : "Create revision"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
