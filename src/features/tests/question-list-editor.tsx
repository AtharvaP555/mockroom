"use client";

import { useActionState, useState } from "react";
import {
  removeQuestionFromTestVersionAction,
  reorderTestVersionQuestionsAction,
} from "./actions";
import type { TestSnapshotRecord } from "./queries";
import type { JsonObject, JsonValue } from "@/features/questions/validation";

type QuestionListEditorProps = {
  testId: string;
  versionId: string;
  snapshots: TestSnapshotRecord[];
  editable: boolean;
};

function getContentText(content: JsonObject | JsonValue[]): string {
  if (!Array.isArray(content) && typeof content.text === "string") {
    return content.text;
  }

  return JSON.stringify(content);
}

export default function QuestionListEditor({
  testId,
  versionId,
  snapshots,
  editable,
}: QuestionListEditorProps) {
  const originalIds = snapshots.map((snapshot) => snapshot.id);

  const [orderedIds, setOrderedIds] = useState(originalIds);

  const [removeState, removeAction, isRemoving] = useActionState(
    removeQuestionFromTestVersionAction,
    {},
  );

  const [reorderState, reorderAction, isReordering] = useActionState(
    reorderTestVersionQuestionsAction,
    {},
  );

  const snapshotMap = new Map(
    snapshots.map((snapshot) => [snapshot.id, snapshot]),
  );

  const orderedSnapshots = orderedIds.flatMap((id) => {
    const snapshot = snapshotMap.get(id);
    return snapshot ? [snapshot] : [];
  });

  const hasOrderChanged =
    JSON.stringify(orderedIds) !== JSON.stringify(originalIds);

  function moveQuestion(index: number, direction: -1 | 1) {
    const targetIndex = index + direction;

    if (targetIndex < 0 || targetIndex >= orderedIds.length) {
      return;
    }

    setOrderedIds((current) => {
      const updated = [...current];

      [updated[index], updated[targetIndex]] = [
        updated[targetIndex],
        updated[index],
      ];

      return updated;
    });
  }

  if (snapshots.length === 0) {
    return (
      <div className="px-6 py-14 text-center">
        <p className="font-semibold">No questions added yet.</p>
        <p className="mt-2 text-sm text-muted">
          This version is currently empty.
        </p>
      </div>
    );
  }

  return (
    <div>
      {(removeState.error || reorderState.error) && (
        <div
          role="alert"
          className="border-b border-danger/20 bg-danger/5 px-6 py-4 text-sm text-danger"
        >
          {removeState.error || reorderState.error}
        </div>
      )}

      {editable && (
        <form
          id="reorder-test-questions"
          action={reorderAction}
          className="flex flex-col justify-between gap-3 border-b border-border bg-background/60 px-6 py-4 sm:flex-row sm:items-center"
        >
          <div>
            <p className="text-sm font-semibold">Question ordering</p>
            <p className="mt-1 text-xs text-muted">
              Use the arrows to change the order, then save.
            </p>
          </div>

          <input type="hidden" name="testId" value={testId} />
          <input type="hidden" name="versionId" value={versionId} />
          <input
            type="hidden"
            name="questionIds"
            value={JSON.stringify(orderedIds)}
          />

          <button
            type="submit"
            disabled={!hasOrderChanged || isReordering || isRemoving}
            className="rounded-lg bg-primary px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isReordering ? "Saving order..." : "Save order"}
          </button>
        </form>
      )}

      <div className="divide-y divide-border">
        {orderedSnapshots.map((snapshot, index) => (
          <div
            key={snapshot.id}
            className="flex flex-col gap-4 px-6 py-5 lg:flex-row lg:items-center"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-background font-mono text-sm font-bold">
              {index + 1}
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium leading-6">
                {getContentText(snapshot.prompt)}
              </p>

              <div className="mt-3 flex flex-wrap gap-2">
                <span className="rounded-md border border-border px-2 py-1 font-mono text-[10px] font-semibold">
                  {snapshot.question_type.toUpperCase()}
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

            {editable && (
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <button
                  type="button"
                  aria-label={`Move question ${index + 1} up`}
                  disabled={index === 0 || isReordering || isRemoving}
                  onClick={() => moveQuestion(index, -1)}
                  className="rounded-lg border border-border px-3 py-2 text-sm font-semibold transition hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-30"
                >
                  ↑
                </button>

                <button
                  type="button"
                  aria-label={`Move question ${index + 1} down`}
                  disabled={
                    index === orderedSnapshots.length - 1 ||
                    isReordering ||
                    isRemoving
                  }
                  onClick={() => moveQuestion(index, 1)}
                  className="rounded-lg border border-border px-3 py-2 text-sm font-semibold transition hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-30"
                >
                  ↓
                </button>

                <form
                  action={removeAction}
                  onSubmit={(event) => {
                    if (
                      !window.confirm(
                        "Remove this question from the draft? Its snapshot and protected answer will be deleted.",
                      )
                    ) {
                      event.preventDefault();
                    }
                  }}
                >
                  <input type="hidden" name="testId" value={testId} />
                  <input type="hidden" name="versionId" value={versionId} />
                  <input type="hidden" name="snapshotId" value={snapshot.id} />

                  <button
                    type="submit"
                    disabled={isRemoving || isReordering}
                    className="rounded-lg border border-danger/30 px-3 py-2 text-xs font-semibold text-danger transition hover:bg-danger/5 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {isRemoving ? "Removing..." : "Remove"}
                  </button>
                </form>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
