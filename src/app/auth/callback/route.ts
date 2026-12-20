import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");

  if (!code) {
    return NextResponse.redirect(
      new URL("/login?error=confirmation-failed", url.origin),
    );
  }

  const supabase = await createClient();

  const { error: exchangeError } =
    await supabase.auth.exchangeCodeForSession(code);

  if (exchangeError) {
    return NextResponse.redirect(
      new URL("/login?error=confirmation-failed", url.origin),
    );
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    await supabase.auth.signOut();

    return NextResponse.redirect(
      new URL("/login?error=confirmation-failed", url.origin),
    );
  }

  const { data: role, error: roleError } = await supabase.rpc("get_my_role");

  if (roleError || (role !== "admin" && role !== "student")) {
    await supabase.auth.signOut();

    return NextResponse.redirect(
      new URL("/login?error=account-unavailable", url.origin),
    );
  }

  return NextResponse.redirect(
    new URL(role === "admin" ? "/admin" : "/dashboard", url.origin),
  );
}
