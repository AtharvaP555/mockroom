"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type AuthActionState = {
  error?: string;
  success?: string;
};

type SupabaseServerClient = Awaited<ReturnType<typeof createClient>>;

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getField(formData: FormData, name: string, shouldTrim = true): string {
  const value = formData.get(name);

  if (typeof value !== "string") {
    return "";
  }

  return shouldTrim ? value.trim() : value;
}

async function redirectByRole(supabase: SupabaseServerClient): Promise<never> {
  const { data: role, error } = await supabase.rpc("get_my_role");

  if (error || (role !== "admin" && role !== "student")) {
    await supabase.auth.signOut();
    redirect("/login?error=account-unavailable");
  }

  revalidatePath("/", "layout");

  redirect(role === "admin" ? "/admin" : "/dashboard");
}

export async function loginAction(
  _previousState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const email = getField(formData, "email").toLowerCase();
  const password = getField(formData, "password", false);

  if (!emailPattern.test(email) || !password) {
    return { error: "Enter a valid email address and password." };
  }

  const supabase = await createClient();

  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    return { error: "The email address or password is incorrect." };
  }

  return redirectByRole(supabase);
}

export async function registerAction(
  _previousState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const fullName = getField(formData, "fullName");
  const email = getField(formData, "email").toLowerCase();
  const password = getField(formData, "password", false);

  if (fullName.length < 1 || fullName.length > 120) {
    return { error: "Name must contain between 1 and 120 characters." };
  }

  if (!emailPattern.test(email)) {
    return { error: "Enter a valid email address." };
  }

  if (password.length < 8) {
    return { error: "Password must contain at least 8 characters." };
  }

  const requestHeaders = await headers();
  const origin = requestHeaders.get("origin");

  if (!origin) {
    return { error: "Unable to determine the registration URL." };
  }

  const supabase = await createClient();

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName,
      },
      emailRedirectTo: new URL("/auth/callback", origin).toString(),
    },
  });

  if (error) {
    return {
      error:
        error.status === 429
          ? "Too many registration attempts. Please try again later."
          : "Unable to create your account. Check your details or try signing in.",
    };
  }

  // If email confirmation is disabled, Supabase may create
  // an authenticated session immediately.
  if (data.session) {
    return redirectByRole(supabase);
  }

  return {
    success:
      "Account created. Please check your email and confirm your address before signing in.",
  };
}

export async function logoutAction(): Promise<void> {
  const supabase = await createClient();

  await supabase.auth.signOut();

  revalidatePath("/", "layout");

  redirect("/");
}
