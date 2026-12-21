import "server-only";

import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth/guards";
import type {
  JsonObject,
  JsonValue,
  QuestionOption,
  QuestionType,
} from "@/features/questions/validation";

export type TestStatus = "draft" | "published" | "archived";
export type TestVisibility = "public" | "unlisted" | "private";

export type TestRecord = {
  id: string;
  created_by: string;
  title: string;
  description: string | null;
  instructions: JsonObject | JsonValue[];
  duration_minutes: number;
  visibility: TestVisibility;
  status: TestStatus;
  published_version_id: string | null;
  settings: JsonObject;
  created_at: string;
  updated_at: string;
};

export type TestVersionRecord = {
  id: string;
  test_id: string;
  version_number: number;
  created_by: string;
  title: string;
  description: string | null;
  instructions: JsonObject | JsonValue[];
  duration_minutes: number;
  question_count: number;
  total_marks: number;
  settings: JsonObject;
  published_at: string | null;
  created_at: string;
};

export type TestSnapshotRecord = {
  id: string;
  test_version_id: string;
  source_question_id: string;
  position: number;
  section_name: string | null;
  question_type: QuestionType;
  prompt: JsonObject | JsonValue[];
  options: QuestionOption[];
  marks: number;
  negative_marks: number;
};

export type QuestionBankItem = {
  id: string;
  question_type: QuestionType;
  subject: string;
  topic: string;
  difficulty: "easy" | "medium" | "hard" | null;
  prompt: JsonObject | JsonValue[];
  options: QuestionOption[];
  marks: number;
  negative_marks: number;
  updated_at: string;
};

export type TestListRecord = TestRecord & {
  versions: TestVersionRecord[];
};

export type TestListResult = {
  tests: TestListRecord[];
  totalCount: number;
  page: number;
  pageSize: number;
};

export type TestManagementData = {
  test: TestRecord;
  versions: TestVersionRecord[];
  selectedVersion: TestVersionRecord;
  snapshots: TestSnapshotRecord[];
  availableQuestions: QuestionBankItem[];
};

const PAGE_SIZE = 25;

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const TEST_COLUMNS =
  "id, created_by, title, description, instructions, duration_minutes, visibility, status, published_version_id, settings, created_at, updated_at";

const VERSION_COLUMNS =
  "id, test_id, version_number, created_by, title, description, instructions, duration_minutes, question_count, total_marks, settings, published_at, created_at";

const SNAPSHOT_COLUMNS =
  "id, test_version_id, source_question_id, position, section_name, question_type, prompt, options, marks, negative_marks";

const QUESTION_BANK_COLUMNS =
  "id, question_type, subject, topic, difficulty, prompt, options, marks, negative_marks, updated_at";

export async function listTests(requestedPage = 1): Promise<TestListResult> {
  await requireRole("admin");

  const page =
    Number.isSafeInteger(requestedPage) && requestedPage > 0
      ? requestedPage
      : 1;

  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  const supabase = await createClient();

  const { data, error, count } = await supabase
    .from("tests")
    .select(TEST_COLUMNS, { count: "exact" })
    .order("updated_at", { ascending: false })
    .range(from, to);

  if (error) {
    throw new Error("Unable to load tests.");
  }

  const tests = (data ?? []) as unknown as TestRecord[];
  const testIds = tests.map((test) => test.id);

  let versions: TestVersionRecord[] = [];

  if (testIds.length > 0) {
    const { data: versionData, error: versionError } = await supabase
      .from("test_versions")
      .select(VERSION_COLUMNS)
      .in("test_id", testIds)
      .order("version_number", { ascending: false });

    if (versionError) {
      throw new Error("Unable to load test versions.");
    }

    versions = (versionData ?? []) as unknown as TestVersionRecord[];
  }

  return {
    tests: tests.map((test) => ({
      ...test,
      versions: versions.filter((version) => version.test_id === test.id),
    })),
    totalCount: count ?? 0,
    page,
    pageSize: PAGE_SIZE,
  };
}

export async function getTestForManagement(
  testId: string,
  requestedVersionId?: string,
): Promise<TestManagementData | null> {
  await requireRole("admin");

  if (!UUID_PATTERN.test(testId)) {
    return null;
  }

  const supabase = await createClient();

  const { data: testData, error: testError } = await supabase
    .from("tests")
    .select(TEST_COLUMNS)
    .eq("id", testId)
    .maybeSingle();

  if (testError) {
    throw new Error("Unable to load the requested test.");
  }

  if (!testData) {
    return null;
  }

  const test = testData as unknown as TestRecord;

  const { data: versionData, error: versionError } = await supabase
    .from("test_versions")
    .select(VERSION_COLUMNS)
    .eq("test_id", testId)
    .order("version_number", { ascending: false });

  if (versionError) {
    throw new Error("Unable to load test versions.");
  }

  const versions = (versionData ?? []) as unknown as TestVersionRecord[];

  if (versions.length === 0) {
    throw new Error("This test has no version records.");
  }

  const selectedVersion =
    (requestedVersionId && UUID_PATTERN.test(requestedVersionId)
      ? versions.find((version) => version.id === requestedVersionId)
      : undefined) ??
    versions.find((version) => version.id === test.published_version_id) ??
    versions[0];

  const { data: snapshotData, error: snapshotError } = await supabase
    .from("test_version_questions")
    .select(SNAPSHOT_COLUMNS)
    .eq("test_version_id", selectedVersion.id)
    .order("position", { ascending: true });

  if (snapshotError) {
    throw new Error("Unable to load the questions in this version.");
  }

  const snapshots = (snapshotData ?? []) as unknown as TestSnapshotRecord[];

  const existingSourceIds = new Set(
    snapshots.map((snapshot) => snapshot.source_question_id),
  );

  let availableQuestions: QuestionBankItem[] = [];

  if (selectedVersion.published_at === null && test.status !== "archived") {
    const { data: questionData, error: questionError } = await supabase
      .from("questions")
      .select(QUESTION_BANK_COLUMNS)
      .eq("is_active", true)
      .order("updated_at", { ascending: false })
      .limit(100);

    if (questionError) {
      throw new Error("Unable to load available questions.");
    }

    availableQuestions = (
      (questionData ?? []) as unknown as QuestionBankItem[]
    ).filter((question) => !existingSourceIds.has(question.id));
  }

  return {
    test,
    versions,
    selectedVersion,
    snapshots,
    availableQuestions,
  };
}
