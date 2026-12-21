"use client";

import { useActionState } from "react";
import { updateTestDraftAction } from "./actions";
import type { JsonObject } from "@/features/questions/validation";
import type { TestVisibility } from "./queries";

type TestMetadataFormProps = {
  testId: string;
  versionId: string;
  title: string;
  description: string | null;
  instructions: string;
  durationMinutes: number;
  visibility: TestVisibility;
  settings: JsonObject;
};

export default function TestMetadataForm({
  testId,
  versionId,
  title,
  description,
  instructions,
  durationMinutes,
  visibility,
  settings,
}: TestMetadataFormProps) {
  const [state, formAction, isPending] = useActionState(
    updateTestDraftAction,
    {},
  );

  return (
    <form action={formAction} className="space-y-6">
      <input type="hidden" name="testId" value={testId} />
      <input type="hidden" name="versionId" value={versionId} />
      <input type="hidden" name="settings" value={JSON.stringify(settings)} />

      {state.error && (
        <div
          role="alert"
          className="rounded-xl border border-danger/20 bg-danger/5 px-5 py-4 text-sm font-medium text-danger"
        >
          {state.error}
        </div>
      )}

      <div>
        <label htmlFor="title" className="mb-2 block text-sm font-semibold">
          Test title
        </label>
        <input
          id="title"
          name="title"
          type="text"
          required
          maxLength={200}
          defaultValue={title}
          className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none transition focus:border-primary"
        />
      </div>

      <div>
        <label
          htmlFor="description"
          className="mb-2 block text-sm font-semibold"
        >
          Description
        </label>
        <textarea
          id="description"
          name="description"
          rows={3}
          maxLength={5000}
          defaultValue={description ?? ""}
          className="w-full resize-y rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none transition focus:border-primary"
        />
      </div>

      <div>
        <label
          htmlFor="instructions"
          className="mb-2 block text-sm font-semibold"
        >
          Examination instructions
        </label>
        <textarea
          id="instructions"
          name="instructions"
          rows={4}
          defaultValue={instructions}
          className="w-full resize-y rounded-xl border border-border bg-background px-4 py-3 text-sm leading-6 outline-none transition focus:border-primary"
        />
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <label
            htmlFor="durationMinutes"
            className="mb-2 block text-sm font-semibold"
          >
            Duration (minutes)
          </label>
          <input
            id="durationMinutes"
            name="durationMinutes"
            type="number"
            required
            min={1}
            max={1440}
            step={1}
            defaultValue={durationMinutes}
            className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none transition focus:border-primary"
          />
        </div>

        <div>
          <label
            htmlFor="visibility"
            className="mb-2 block text-sm font-semibold"
          >
            Visibility
          </label>
          <select
            id="visibility"
            name="visibility"
            required
            defaultValue={visibility}
            className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none transition focus:border-primary"
          >
            <option value="private">Private — Admin only</option>
            <option value="unlisted">Unlisted — Accessible by link</option>
            <option value="public">Public — Student catalogue</option>
          </select>
        </div>
      </div>

      <div className="flex justify-end border-t border-border pt-5">
        <button
          type="submit"
          disabled={isPending}
          className="rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-white transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending ? "Saving changes..." : "Save metadata"}
        </button>
      </div>
    </form>
  );
}
