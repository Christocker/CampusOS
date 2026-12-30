import { getUsableSubjects } from "@/lib/enrollment";
import { requireUser } from "@/lib/session";
import { SessionExpired } from "@/components/auth/SessionExpired";
import { Screen } from "@/components/layout/Screen";
import { AskChat } from "@/components/ask/AskChat";
import { aiEnabled, photosEnabled } from "@/features/ask/model";

export default async function AskPage() {
  const user = await requireUser();
  if (!user) return <SessionExpired />;
  const subjects = (await getUsableSubjects(user.id)).map(({ id, name, classCode }) => ({ id, name, classCode }));
  return (
    <Screen title="Ask" subtitle="Your exams, tasks and events" back="/">
      <AskChat aiEnabled={aiEnabled()} photosEnabled={photosEnabled()} subjects={subjects} />
    </Screen>
  );
}
