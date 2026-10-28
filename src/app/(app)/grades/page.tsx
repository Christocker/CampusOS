import Link from "next/link";
import { Calculator } from "lucide-react";
import { GradeCalculator } from "@/components/grades/GradeCalculator";
import { ScreenHeader } from "@/components/layout/ScreenHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { Button } from "@/components/ui/Button";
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
    <div>
      <ScreenHeader
        title="Grade Calculator"
        subtitle="Weighted midterm and final grades"
      />

      {options.length ? (
        <GradeCalculator subjects={options} initialSubjectId={subject} />
      ) : (
        <EmptyState
          icon={<Calculator className="size-5" />}
          title="No subjects yet"
          description="Enroll in a subject first, then come back to compute your grades."
          action={
            <Link href="/subjects">
              <Button size="sm">Browse subjects</Button>
            </Link>
          }
        />
      )}
    </div>
  );
}
