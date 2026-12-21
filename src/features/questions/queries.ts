import "server-only";

import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth/guards";
import type {
  Difficulty,
  JsonObject,
  JsonValue,
  QuestionOption,
  QuestionType,
} from "./validation";

const QUESTION_COLUMNS =
  "id, question_type, subject, topic, difficulty, prompt, options, tags, marks, negative_marks, is_active, created_at, updated_at";

export type QuestionRecord = {
  id: string;
  question_type: QuestionType;
  subject: string;
  topic: string;
  difficulty: Difficulty | null;
  prompt: JsonObject | JsonValue[];
  options: QuestionOption[];
  tags: string[];
  marks: number;
  negative_marks: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type QuestionWithAnswer = QuestionRecord & {
  answer_key: JsonValue;
  explanation: JsonObject | JsonValue[];
};

export type QuestionListResult = {
  questions: QuestionRecord[];
  totalCount: number;
  page: number;
  pageSize: number;
};

const PAGE_SIZE = 50;

export async function listQuestions(
  requestedPage = 1,
): Promise<QuestionListResult> {
  await requireRole("admin");

  const page =
    Number.isSafeInteger(requestedPage) && requestedPage > 0
      ? requestedPage
      : 1;

  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  const supabase = await createClient();

  const { data, error, count } = await supabase
    .from("questions")
    .select(QUESTION_COLUMNS, { count: "exact" })
    .order("updated_at", { ascending: false })
    .range(from, to);

  if (error) {
    throw new Error("Unable to load the question bank.");
  }

  return {
    questions: (data ?? []) as unknown as QuestionRecord[],
    totalCount: count ?? 0,
    page,
    pageSize: PAGE_SIZE,
  };
}

export async function getQuestionForEdit(
  questionId: string,
): Promise<QuestionWithAnswer | null> {
  await requireRole("admin");

  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      questionId,
    )
  ) {
    return null;
  }

  const supabase = await createClient();

  const { data: question, error: questionError } = await supabase
    .from("questions")
    .select(QUESTION_COLUMNS)
    .eq("id", questionId)
    .maybeSingle();

  if (questionError) {
    throw new Error("Unable to load the requested question.");
  }

  if (!question) {
    return null;
  }

  // Answer keys are available only through the admin RPC.
  const { data: answerRows, error: answerError } = await supabase.rpc(
    "admin_get_question_answer",
    {
      p_question_id: questionId,
    },
  );

  if (answerError) {
    throw new Error("Unable to load the question's protected answer.");
  }

  const answer = Array.isArray(answerRows) ? answerRows[0] : null;

  if (!answer) {
    throw new Error("The question has no protected answer record.");
  }

  const answerData = answer as {
    answer_key: JsonValue;
    explanation: JsonObject | JsonValue[];
  };

  return {
    ...(question as unknown as QuestionRecord),
    answer_key: answerData.answer_key,
    explanation: answerData.explanation,
  };
}
