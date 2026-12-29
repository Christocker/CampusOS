import { requireUser } from "@/lib/session";
import { SessionExpired } from "@/components/auth/SessionExpired";
import { Screen } from "@/components/layout/Screen";
import { AskChat } from "@/components/ask/AskChat";
import { aiEnabled } from "@/features/ask/model";

export default async function AskPage() {
  const user = await requireUser();
  if (!user) return <SessionExpired />;
  return (
    <Screen title="Ask" subtitle="About your exams, tasks and events" back="/">
      <AskChat aiEnabled={aiEnabled()} />
    </Screen>
  );
}
