import { getCurrentUser } from "@/lib/session";
import { getUsableSubjects } from "@/lib/enrollment";
import { Navigation } from "@/components/layout/Navigation";
import { RealtimeProvider } from "@/components/layout/RealtimeProvider";

export async function AppShell({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  // Cached per request: deduped with the dashboard which uses the same call.
  // Send just what the create forms need.
  const subjects = (user ? await getUsableSubjects(user.id) : []).map(({ id, name, classCode }) => ({
    id,
    name,
    classCode,
  }));

  return (
    <>
      <RealtimeProvider />
      <Navigation subjects={subjects} name={user?.name ?? ""} isAdmin={user?.role === "ADMIN"} />
      <main className="mx-auto min-h-dvh max-w-2xl px-4 pb-[calc(120px+env(safe-area-inset-bottom))] sm:px-6 lg:ml-[272px] lg:mr-0 lg:max-w-none lg:pb-12 xl:px-10">
        <div className="mx-auto max-w-5xl">{children}</div>
      </main>
    </>
  );
}
