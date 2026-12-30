import Link from "next/link";
import { GradeCalculator } from "@/components/grades/GradeCalculator";
import { Screen } from "@/components/layout/Screen";
import { EmptyState } from "@/components/ui/EmptyState";
import { buttonClass } from "@/components/ui/Button";
import { getUsableSubjects } from "@/lib/enrollment";
import { requireUser } from "@/lib/session";
import { SessionExpired } from "@/components/auth/SessionExpired";

export default async function GradesPage({
  searchParams,
}: {
  searchParams: Promise<{ subject?: string }>;
}) {
  const user = await requireUser();
  if (!user) return <SessionExpired />;

  const [{ subject }, subjects] = await Promise.all([
    searchParams,
    getUsableSubjects(user.id),
  ]);

  const options = subjects.map(({ id, name, classCode, color }) => ({
    id,
    name,
    classCode,
    color,
  }));

  return (
    <Screen title="Grade Calculator" subtitle="Weighted midterm and final grades" back="/">
      {options.length ? (
        <GradeCalculator userId={user.id} subjects={options} initialSubjectId={subject} />
      ) : (
        <EmptyState
          icon="calculator"
          tone="orange"
          title="No subjects yet"
          description="Enroll in a subject first, then come back to compute your grades."
          action={
            <Link href="/subjects" className={buttonClass()}>
              Browse subjects
            </Link>
          }
        />
      )}
    </Screen>
  );
}
