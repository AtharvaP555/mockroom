import type { JsonObject } from "@/features/questions/validation";

export type TestVisibility = "public" | "unlisted" | "private";

export type TestCreateInput = {
  title: string;
  description: string | null;
  instructions: {
    text: string;
  };
  durationMinutes: number;
  visibility: TestVisibility;
  settings: JsonObject;
};

type ParseResult =
  | { data: TestCreateInput; error?: never }
  | { data?: never; error: string };

function getString(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

export function parseTestCreateFormData(formData: FormData): ParseResult {
  const title = getString(formData, "title");
  const description = getString(formData, "description");
  const instructionsText = getString(formData, "instructions");
  const durationValue = getString(formData, "durationMinutes");
  const visibility = getString(formData, "visibility");
  const settingsRaw = getString(formData, "settings");

  if (title.length < 1 || title.length > 200) {
    return {
      error: "Test title must contain between 1 and 200 characters.",
    };
  }

  if (description.length > 5000) {
    return {
      error: "Test description cannot exceed 5000 characters.",
    };
  }

  if (!/^\d+$/.test(durationValue)) {
    return {
      error: "Duration must be a valid whole number of minutes.",
    };
  }

  const durationMinutes = Number(durationValue);

  if (
    !Number.isSafeInteger(durationMinutes) ||
    durationMinutes < 1 ||
    durationMinutes > 1440
  ) {
    return {
      error: "Duration must be between 1 and 1440 minutes.",
    };
  }

  if (!["public", "unlisted", "private"].includes(visibility)) {
    return {
      error: "Select a valid test visibility.",
    };
  }

  let settings: JsonObject = {};

  if (settingsRaw) {
    try {
      const parsed: unknown = JSON.parse(settingsRaw);

      if (
        typeof parsed !== "object" ||
        parsed === null ||
        Array.isArray(parsed)
      ) {
        return { error: "Test settings must be a JSON object." };
      }

      settings = parsed as JsonObject;
    } catch {
      return { error: "Test settings contain invalid JSON." };
    }
  }

  return {
    data: {
      title,
      description: description || null,
      instructions: {
        text: instructionsText,
      },
      durationMinutes,
      visibility: visibility as TestVisibility,
      settings,
    },
  };
}
