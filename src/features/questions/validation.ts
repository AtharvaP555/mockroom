export type QuestionType = "mcq" | "msq" | "nat";
export type Difficulty = "easy" | "medium" | "hard";

export type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonObject
  | JsonValue[];

export type JsonObject = {
  [key: string]: JsonValue;
};

export type QuestionOption = JsonObject & {
  id: string;
};

export type QuestionSaveInput = {
  questionId: string | null;
  questionType: QuestionType;
  subject: string;
  topic: string;
  difficulty: Difficulty | null;
  prompt: JsonObject | JsonValue[];
  options: QuestionOption[];
  tags: string[];
  marks: number;
  negativeMarks: number;
  isActive: boolean;
  answerKey: JsonValue;
  explanation: JsonObject | JsonValue[];
};

type ParseResult =
  | { data: QuestionSaveInput; error?: never }
  | { data?: never; error: string };

function getString(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseJson(
  value: string,
  label: string,
): { value: unknown; error?: never } | { value?: never; error: string } {
  try {
    return { value: JSON.parse(value) as unknown };
  } catch {
    return { error: `${label} must contain valid JSON.` };
  }
}

function parseDecimal(
  value: string,
  label: string,
  allowZero: boolean,
): { value: number; error?: never } | { value?: never; error: string } {
  if (!/^\d{1,6}(\.\d{1,2})?$/.test(value)) {
    return {
      error: `${label} must be a valid number with at most two decimal places.`,
    };
  }

  const number = Number(value);

  if (!Number.isFinite(number) || (allowZero ? number < 0 : number <= 0)) {
    return {
      error: `${label} must be ${allowZero ? "zero or greater" : "greater than zero"}.`,
    };
  }

  return { value: number };
}

export function parseQuestionFormData(formData: FormData): ParseResult {
  const questionId = getString(formData, "questionId") || null;
  const questionType = getString(formData, "questionType");
  const subject = getString(formData, "subject");
  const topic = getString(formData, "topic");
  const difficultyValue = getString(formData, "difficulty");

  if (
    questionId &&
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      questionId,
    )
  ) {
    return { error: "Invalid question ID." };
  }

  if (!["mcq", "msq", "nat"].includes(questionType)) {
    return { error: "Select a valid question type." };
  }

  if (subject.length < 1 || subject.length > 120) {
    return { error: "Subject must contain 1–120 characters." };
  }

  if (topic.length < 1 || topic.length > 160) {
    return { error: "Topic must contain 1–160 characters." };
  }

  if (
    difficultyValue &&
    !["easy", "medium", "hard"].includes(difficultyValue)
  ) {
    return { error: "Select a valid difficulty level." };
  }

  // Parse structured question content.
  const promptResult = parseJson(
    getString(formData, "prompt"),
    "Question prompt",
  );

  if (promptResult.error) {
    return { error: promptResult.error };
  }

  if (!isObject(promptResult.value) && !Array.isArray(promptResult.value)) {
    return {
      error: "Question prompt must be a JSON object or array.",
    };
  }

  // Parse and validate options.
  const optionsResult = parseJson(
    getString(formData, "options"),
    "Question options",
  );

  if (optionsResult.error) {
    return { error: optionsResult.error };
  }

  if (!Array.isArray(optionsResult.value)) {
    return { error: "Question options must be an array." };
  }

  const options: QuestionOption[] = [];

  if (questionType === "nat") {
    if (optionsResult.value.length !== 0) {
      return { error: "NAT questions cannot contain options." };
    }
  } else {
    if (optionsResult.value.length < 2 || optionsResult.value.length > 8) {
      return { error: "MCQ and MSQ questions require 2–8 options." };
    }

    for (const option of optionsResult.value) {
      if (!isObject(option) || typeof option.id !== "string") {
        return {
          error: "Every option must be an object containing a string ID.",
        };
      }

      const id = option.id.trim();

      if (!id) {
        return { error: "Option IDs cannot be empty." };
      }

      options.push({
        ...(option as JsonObject),
        id,
      });
    }

    const optionIds = options.map((option) => option.id);

    if (new Set(optionIds).size !== optionIds.length) {
      return { error: "Option IDs must be unique." };
    }
  }

  // Parse and validate the correct answer.
  const answerResult = parseJson(
    getString(formData, "answerKey"),
    "Answer key",
  );

  if (answerResult.error) {
    return { error: answerResult.error };
  }

  const answerKey = answerResult.value;
  const optionIds = options.map((option) => option.id);

  if (questionType === "mcq") {
    if (
      typeof answerKey !== "string" ||
      !optionIds.includes(answerKey.trim())
    ) {
      return {
        error: "MCQ answer must match one available option ID.",
      };
    }
  }

  if (questionType === "msq") {
    if (
      !Array.isArray(answerKey) ||
      answerKey.length === 0 ||
      !answerKey.every(
        (answer) => typeof answer === "string" && answer.trim().length > 0,
      )
    ) {
      return {
        error: "MSQ answer must be a non-empty array of option IDs.",
      };
    }

    const normalizedAnswers = answerKey.map((answer) =>
      (answer as string).trim(),
    );

    if (
      new Set(normalizedAnswers).size !== normalizedAnswers.length ||
      normalizedAnswers.some((answer) => !optionIds.includes(answer))
    ) {
      return {
        error: "MSQ answers must be unique and match available options.",
      };
    }
  }

  if (questionType === "nat") {
    if (
      !isObject(answerKey) ||
      typeof answerKey.min !== "number" ||
      typeof answerKey.max !== "number" ||
      !Number.isFinite(answerKey.min) ||
      !Number.isFinite(answerKey.max) ||
      answerKey.min > answerKey.max
    ) {
      return {
        error: "NAT answer must contain valid numeric min and max values.",
      };
    }
  }

  // Parse explanation. An empty explanation is allowed.
  const explanationRaw = getString(formData, "explanation");
  const explanationResult = parseJson(explanationRaw || "{}", "Explanation");

  if (explanationResult.error) {
    return { error: explanationResult.error };
  }

  if (
    !isObject(explanationResult.value) &&
    !Array.isArray(explanationResult.value)
  ) {
    return {
      error: "Explanation must be a JSON object or array.",
    };
  }

  // Parse scoring values.
  const marksResult = parseDecimal(
    getString(formData, "marks"),
    "Marks",
    false,
  );

  if (marksResult.error !== undefined) {
    return { error: marksResult.error };
  }

  const negativeMarksResult = parseDecimal(
    getString(formData, "negativeMarks"),
    "Negative marks",
    true,
  );

  if (negativeMarksResult.error !== undefined) {
    return { error: negativeMarksResult.error };
  }

  if (negativeMarksResult.value > marksResult.value) {
    return { error: "Negative marks cannot exceed positive marks." };
  }

  // Parse tags from comma-separated or newline-separated input.
  const tags = [
    ...new Set(
      getString(formData, "tags")
        .split(/[,\n]/)
        .map((tag) => tag.trim())
        .filter(Boolean)
        .map((tag) => tag.slice(0, 50)),
    ),
  ];

  if (tags.length > 20) {
    return { error: "A question can have at most 20 tags." };
  }

  // An explicit "false" value is used when deactivating a question.
  const isActive = getString(formData, "isActive") !== "false";

  return {
    data: {
      questionId,
      questionType: questionType as QuestionType,
      subject,
      topic,
      difficulty: (difficultyValue || null) as Difficulty | null,
      prompt: promptResult.value as JsonObject | JsonValue[],
      options,
      tags,
      marks: marksResult.value,
      negativeMarks: negativeMarksResult.value,
      isActive,
      answerKey: answerKey as JsonValue,
      explanation: explanationResult.value as JsonObject | JsonValue[],
    },
  };
}
