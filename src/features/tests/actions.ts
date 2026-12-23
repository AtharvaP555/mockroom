"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth/guards";
import { parseTestCreateFormData } from "./validation";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type TestActionState = {
  error?: string;
};

export type AddQuestionActionState = {
  error?: string;
};

export type UpdateTestActionState = {
  error?: string;
};

export async function createTestAction(
  _previousState: TestActionState,
  formData: FormData,
): Promise<TestActionState> {
  const parsed = parseTestCreateFormData(formData);

  if (parsed.error !== undefined) {
    return { error: parsed.error };
  }

  await requireRole("admin");

  const supabase = await createClient();
  const test = parsed.data;

  const { data, error } = await supabase.rpc("admin_create_test", {
    p_title: test.title,
    p_description: test.description,
    p_instructions: test.instructions,
    p_duration_minutes: test.durationMinutes,
    p_visibility: test.visibility,
    p_settings: test.settings,
  });

  if (error) {
    return {
      error: `Unable to create the test: ${error.message}`,
    };
  }

  const created = Array.isArray(data) ? data[0] : data;

  if (!created?.test_id || !created?.test_version_id) {
    return {
      error: "The test could not be created successfully.",
    };
  }

  revalidatePath("/admin/tests");
  redirect("/admin/tests?status=created");
}

export async function addQuestionToTestVersionAction(
  _previousState: AddQuestionActionState,
  formData: FormData,
): Promise<AddQuestionActionState> {
  const testId = String(formData.get("testId") ?? "").trim();
  const versionId = String(formData.get("versionId") ?? "").trim();
  const questionId = String(formData.get("questionId") ?? "").trim();
  const sectionName = String(formData.get("sectionName") ?? "").trim();

  if (
    !UUID_PATTERN.test(testId) ||
    !UUID_PATTERN.test(versionId) ||
    !UUID_PATTERN.test(questionId)
  ) {
    return { error: "Invalid test, version or question ID." };
  }

  if (sectionName.length > 120) {
    return {
      error: "Section name cannot exceed 120 characters.",
    };
  }

  await requireRole("admin");

  const supabase = await createClient();

  const { data: test, error: testError } = await supabase
    .from("tests")
    .select("status")
    .eq("id", testId)
    .maybeSingle();

  if (testError || !test) {
    return { error: "Unable to find the requested test." };
  }

  if (test.status === "archived") {
    return { error: "Questions cannot be added to an archived test." };
  }

  const { data: version, error: versionError } = await supabase
    .from("test_versions")
    .select("id, published_at")
    .eq("id", versionId)
    .eq("test_id", testId)
    .maybeSingle();

  if (versionError || !version) {
    return { error: "Unable to find the requested test version." };
  }

  if (version.published_at !== null) {
    return {
      error: "Published versions cannot be modified. Create a revision first.",
    };
  }

  const { data: lastQuestion, error: positionError } = await supabase
    .from("test_version_questions")
    .select("position")
    .eq("test_version_id", versionId)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (positionError) {
    return {
      error: "Unable to determine the next question position.",
    };
  }

  const nextPosition = (lastQuestion?.position ?? 0) + 1;

  const { error: addError } = await supabase.rpc(
    "admin_add_question_to_test_version",
    {
      p_test_version_id: versionId,
      p_source_question_id: questionId,
      p_position: nextPosition,
      p_section_name: sectionName || null,
    },
  );

  if (addError) {
    return {
      error: `Unable to add the question: ${addError.message}`,
    };
  }

  revalidatePath("/admin/tests");
  revalidatePath(`/admin/tests/${testId}/edit`);

  redirect(
    `/admin/tests/${testId}/edit?version=${versionId}&status=question-added`,
  );
}

export async function updateTestDraftAction(
  _previousState: UpdateTestActionState,
  formData: FormData,
): Promise<UpdateTestActionState> {
  const testId = String(formData.get("testId") ?? "").trim();
  const versionId = String(formData.get("versionId") ?? "").trim();

  if (!UUID_PATTERN.test(testId) || !UUID_PATTERN.test(versionId)) {
    return { error: "Invalid test or version ID." };
  }

  const parsed = parseTestCreateFormData(formData);

  if (parsed.error !== undefined) {
    return { error: parsed.error };
  }

  await requireRole("admin");

  const supabase = await createClient();

  const { data: test, error: testError } = await supabase
    .from("tests")
    .select("status")
    .eq("id", testId)
    .maybeSingle();

  if (testError || !test) {
    return { error: "Unable to find the requested test." };
  }

  if (test.status === "archived") {
    return { error: "Archived tests cannot be modified." };
  }

  const { data: version, error: versionError } = await supabase
    .from("test_versions")
    .select("id, published_at")
    .eq("id", versionId)
    .eq("test_id", testId)
    .maybeSingle();

  if (versionError || !version) {
    return { error: "Unable to find the requested test version." };
  }

  if (version.published_at !== null) {
    return {
      error: "Published versions cannot be edited. Create a revision first.",
    };
  }

  const values = parsed.data;

  const { error } = await supabase.rpc("admin_update_test_draft", {
    p_test_id: testId,
    p_test_version_id: versionId,
    p_title: values.title,
    p_description: values.description,
    p_instructions: values.instructions,
    p_duration_minutes: values.durationMinutes,
    p_visibility: values.visibility,
    p_settings: values.settings,
  });

  if (error) {
    return {
      error: `Unable to update the test: ${error.message}`,
    };
  }

  revalidatePath("/admin/tests");
  revalidatePath(`/admin/tests/${testId}/edit`);

  redirect(`/admin/tests/${testId}/edit?version=${versionId}&status=updated`);
}

export type TestWorkflowActionState = {
  error?: string;
};

export async function publishTestVersionAction(
  _previousState: TestWorkflowActionState,
  formData: FormData,
): Promise<TestWorkflowActionState> {
  const testId = String(formData.get("testId") ?? "").trim();
  const versionId = String(formData.get("versionId") ?? "").trim();

  if (!UUID_PATTERN.test(testId) || !UUID_PATTERN.test(versionId)) {
    return { error: "Invalid test or version ID." };
  }

  await requireRole("admin");

  const supabase = await createClient();

  const { data: test, error: testError } = await supabase
    .from("tests")
    .select("status")
    .eq("id", testId)
    .maybeSingle();

  if (testError || !test) {
    return { error: "Unable to find the requested test." };
  }

  if (test.status === "archived") {
    return { error: "Archived tests cannot be published." };
  }

  const { data: version, error: versionError } = await supabase
    .from("test_versions")
    .select("id, published_at")
    .eq("id", versionId)
    .eq("test_id", testId)
    .maybeSingle();

  if (versionError || !version) {
    return { error: "Unable to find the requested version." };
  }

  if (version.published_at !== null) {
    return { error: "This version has already been published." };
  }

  const { data: publishedVersionId, error } = await supabase.rpc(
    "admin_publish_test_version",
    {
      p_test_version_id: versionId,
    },
  );

  if (error) {
    return {
      error: `Unable to publish the test: ${error.message}`,
    };
  }

  if (publishedVersionId !== versionId) {
    return { error: "Test publication could not be verified." };
  }

  revalidatePath("/admin/tests");
  revalidatePath(`/admin/tests/${testId}/edit`);

  redirect(`/admin/tests/${testId}/edit?version=${versionId}&status=published`);
}

export async function createTestRevisionAction(
  _previousState: TestWorkflowActionState,
  formData: FormData,
): Promise<TestWorkflowActionState> {
  const testId = String(formData.get("testId") ?? "").trim();

  if (!UUID_PATTERN.test(testId)) {
    return { error: "Invalid test ID." };
  }

  await requireRole("admin");

  const supabase = await createClient();

  const { data: test, error: testError } = await supabase
    .from("tests")
    .select("status")
    .eq("id", testId)
    .maybeSingle();

  if (testError || !test) {
    return { error: "Unable to find the requested test." };
  }

  if (test.status !== "published") {
    return {
      error: "A revision can only be created from a published test.",
    };
  }

  const { data: revisionId, error } = await supabase.rpc(
    "admin_create_test_revision",
    {
      p_test_id: testId,
    },
  );

  if (error) {
    return {
      error: `Unable to create a revision: ${error.message}`,
    };
  }

  if (typeof revisionId !== "string" || !UUID_PATTERN.test(revisionId)) {
    return { error: "The new revision could not be verified." };
  }

  revalidatePath("/admin/tests");
  revalidatePath(`/admin/tests/${testId}/edit`);

  redirect(
    `/admin/tests/${testId}/edit?version=${revisionId}&status=revision-created`,
  );
}

export async function removeQuestionFromTestVersionAction(
  _previousState: TestWorkflowActionState,
  formData: FormData,
): Promise<TestWorkflowActionState> {
  const testId = String(formData.get("testId") ?? "").trim();
  const versionId = String(formData.get("versionId") ?? "").trim();
  const snapshotId = String(formData.get("snapshotId") ?? "").trim();

  if (
    !UUID_PATTERN.test(testId) ||
    !UUID_PATTERN.test(versionId) ||
    !UUID_PATTERN.test(snapshotId)
  ) {
    return { error: "Invalid test, version or question ID." };
  }

  await requireRole("admin");

  const supabase = await createClient();

  const { data: test, error: testError } = await supabase
    .from("tests")
    .select("status")
    .eq("id", testId)
    .maybeSingle();

  if (testError || !test) {
    return { error: "Unable to find the requested test." };
  }

  if (test.status === "archived") {
    return { error: "Archived tests cannot be modified." };
  }

  const { data: version, error: versionError } = await supabase
    .from("test_versions")
    .select("published_at")
    .eq("id", versionId)
    .eq("test_id", testId)
    .maybeSingle();

  if (versionError || !version) {
    return { error: "Unable to find the requested version." };
  }

  if (version.published_at !== null) {
    return { error: "Published versions cannot be modified." };
  }

  const { error } = await supabase.rpc(
    "admin_remove_question_from_test_version",
    {
      p_test_version_id: versionId,
      p_question_id: snapshotId,
    },
  );

  if (error) {
    return {
      error: `Unable to remove the question: ${error.message}`,
    };
  }

  revalidatePath(`/admin/tests/${testId}/edit`);
  revalidatePath("/admin/tests");

  redirect(
    `/admin/tests/${testId}/edit?version=${versionId}&status=question-removed`,
  );
}

export async function reorderTestVersionQuestionsAction(
  _previousState: TestWorkflowActionState,
  formData: FormData,
): Promise<TestWorkflowActionState> {
  const testId = String(formData.get("testId") ?? "").trim();
  const versionId = String(formData.get("versionId") ?? "").trim();
  const rawQuestionIds = String(formData.get("questionIds") ?? "");

  if (!UUID_PATTERN.test(testId) || !UUID_PATTERN.test(versionId)) {
    return { error: "Invalid test or version ID." };
  }

  let questionIds: unknown;

  try {
    questionIds = JSON.parse(rawQuestionIds) as unknown;
  } catch {
    return { error: "Invalid question order." };
  }

  if (
    !Array.isArray(questionIds) ||
    questionIds.length === 0 ||
    !questionIds.every(
      (id): id is string => typeof id === "string" && UUID_PATTERN.test(id),
    )
  ) {
    return { error: "The question order contains invalid IDs." };
  }

  if (new Set(questionIds).size !== questionIds.length) {
    return { error: "Duplicate questions are not allowed." };
  }

  await requireRole("admin");

  const supabase = await createClient();

  const { data: test, error: testError } = await supabase
    .from("tests")
    .select("status")
    .eq("id", testId)
    .maybeSingle();

  if (testError || !test) {
    return { error: "Unable to find the requested test." };
  }

  if (test.status === "archived") {
    return { error: "Archived tests cannot be modified." };
  }

  const { data: version, error: versionError } = await supabase
    .from("test_versions")
    .select("published_at")
    .eq("id", versionId)
    .eq("test_id", testId)
    .maybeSingle();

  if (versionError || !version) {
    return { error: "Unable to find the requested version." };
  }

  if (version.published_at !== null) {
    return { error: "Published versions cannot be reordered." };
  }

  const { error } = await supabase.rpc("admin_reorder_test_version_questions", {
    p_test_version_id: versionId,
    p_question_ids: questionIds,
  });

  if (error) {
    return {
      error: `Unable to reorder questions: ${error.message}`,
    };
  }

  revalidatePath(`/admin/tests/${testId}/edit`);
  revalidatePath("/admin/tests");

  redirect(
    `/admin/tests/${testId}/edit?version=${versionId}&status=questions-reordered`,
  );
}
