"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth/guards";
import { parseQuestionFormData } from "./validation";
import { redirect } from "next/navigation";

export type QuestionActionState = {
  error?: string;
  success?: string;
  questionId?: string;
};

export async function saveQuestionAction(
  _previousState: QuestionActionState,
  formData: FormData,
): Promise<QuestionActionState> {
  const parsed = parseQuestionFormData(formData);

  if (parsed.error !== undefined) {
    return { error: parsed.error };
  }
  await requireRole("admin");

  const supabase = await createClient();
  const question = parsed.data;

  const { data: questionId, error } = await supabase.rpc(
    "admin_save_question",
    {
      p_question_id: question.questionId,
      p_question_type: question.questionType,
      p_subject: question.subject,
      p_topic: question.topic,
      p_difficulty: question.difficulty,
      p_prompt: question.prompt,
      p_options: question.options,
      p_tags: question.tags,
      p_marks: question.marks,
      p_negative_marks: question.negativeMarks,
      p_is_active: question.isActive,
      p_answer_key: question.answerKey,
      p_explanation: question.explanation,
    },
  );

  if (error) {
    return {
      error: `Unable to save the question: ${error.message}`,
    };
  }

  if (!questionId) {
    return {
      error: "The question was not saved successfully.",
    };
  }

  revalidatePath("/admin/questions");

  redirect(
    `/admin/questions?status=${question.questionId ? "updated" : "created"}`,
  );
}
