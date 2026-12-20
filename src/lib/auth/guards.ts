import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type AppRole = "admin" | "student";

export async function requireRole(requiredRole: AppRole): Promise<void> {
  const supabase = await createClient();

  // Verify the authenticated user.
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    redirect("/login");
  }

  // Retrieve the role assigned by the database.
  const { data: role, error: roleError } = await supabase.rpc("get_my_role");

  if (roleError || (role !== "admin" && role !== "student")) {
    redirect("/login?error=account-unavailable");
  }

  // Send users to their own workspace.
  if (role !== requiredRole) {
    redirect(role === "admin" ? "/admin" : "/dashboard");
  }
}
