import type { ReactNode } from "react";
import { requireRole } from "@/lib/auth/guards";

export default async function ExamLayout({
  children,
}: {
  children: ReactNode;
}) {
  await requireRole("student");

  return (
    <main className="min-h-screen bg-background text-foreground">
      {children}
    </main>
  );
}
