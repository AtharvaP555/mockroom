"use client";

import Link from "next/link";
import { useActionState } from "react";
import { createTestAction } from "./actions";

export default function TestCreateForm() {
  const [state, formAction, isPending] = useActionState(createTestAction, {});

  return (
    <form action={formAction} className="space-y-8">
      {state.error && (
        <div
          role="alert"
          className="rounded-xl border border-danger/20 bg-danger/5 px-5 py-4 text-sm font-medium text-danger"
        >
          {state.error}
        </div>
      )}

      <section className="rounded-2xl border border-border bg-surface p-6 sm:p-8">
        <div>
          <p className="font-mono text-[10px] tracking-[0.16em] text-muted">
            TEST DETAILS
          </p>
          <h3 className="mt-2 text-lg font-bold">Basic information</h3>
          <p className="mt-1 text-sm text-muted">
            Set the examination title and provide students with context.
          </p>
        </div>

        <div className="mt-7 space-y-6">
          <div>
            <label htmlFor="title" className="mb-2 block text-sm font-semibold">
              Test title <span className="text-danger">*</span>
            </label>
            <input
              id="title"
              name="title"
              type="text"
              required
              maxLength={200}
              placeholder="e.g. GATE Computer Networks Mock Test 01"
              className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none transition placeholder:text-muted/60 focus:border-primary"
            />
            <p className="mt-2 text-xs text-muted">Maximum 200 characters.</p>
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
              placeholder="Describe the subjects, syllabus coverage or purpose of this test."
              className="w-full resize-y rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none transition placeholder:text-muted/60 focus:border-primary"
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
              rows={5}
              placeholder="Enter instructions that students should read before starting the examination."
              className="w-full resize-y rounded-xl border border-border bg-background px-4 py-3 text-sm leading-6 outline-none transition placeholder:text-muted/60 focus:border-primary"
            />
            <p className="mt-2 text-xs text-muted">
              These instructions are stored with the test and can be revised
              later.
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-6 sm:p-8">
        <div>
          <p className="font-mono text-[10px] tracking-[0.16em] text-muted">
            EXAMINATION CONFIGURATION
          </p>
          <h3 className="mt-2 text-lg font-bold">Duration and visibility</h3>
          <p className="mt-1 text-sm text-muted">
            Configure how long the examination lasts and who can access it.
          </p>
        </div>

        <div className="mt-7 grid gap-6 sm:grid-cols-2">
          <div>
            <label
              htmlFor="durationMinutes"
              className="mb-2 block text-sm font-semibold"
            >
              Duration (minutes) <span className="text-danger">*</span>
            </label>
            <input
              id="durationMinutes"
              name="durationMinutes"
              type="number"
              required
              min={1}
              max={1440}
              step={1}
              defaultValue={180}
              className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none transition focus:border-primary"
            />
            <p className="mt-2 text-xs text-muted">
              Enter a value between 1 and 1440 minutes.
            </p>
          </div>

          <div>
            <label
              htmlFor="visibility"
              className="mb-2 block text-sm font-semibold"
            >
              Visibility <span className="text-danger">*</span>
            </label>
            <select
              id="visibility"
              name="visibility"
              required
              defaultValue="private"
              className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none transition focus:border-primary"
            >
              <option value="private">Private — Admin only</option>
              <option value="unlisted">Unlisted — Accessible by link</option>
              <option value="public">Public — Student catalogue</option>
            </select>
            <p className="mt-2 text-xs text-muted">
              You can change visibility later.
            </p>
          </div>
        </div>
      </section>

      <div className="flex flex-col-reverse justify-end gap-3 sm:flex-row">
        <Link
          href="/admin/tests"
          className="inline-flex items-center justify-center rounded-xl border border-border px-6 py-3 text-sm font-semibold transition hover:border-primary/40 hover:text-primary"
        >
          Cancel
        </Link>

        <button
          type="submit"
          disabled={isPending}
          className="inline-flex items-center justify-center rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-white transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending ? "Creating test..." : "Create test"}
        </button>
      </div>
    </form>
  );
}
