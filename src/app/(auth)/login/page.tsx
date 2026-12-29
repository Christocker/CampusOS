import { LoginForm } from "@/components/auth/LoginForm";
import { AppMark } from "@/components/layout/AppMark";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  const { callbackUrl } = await searchParams;
  // Only allow same-origin relative redirect targets.
  const safeCallbackUrl =
    callbackUrl && callbackUrl.startsWith("/") && !callbackUrl.startsWith("//")
      ? callbackUrl
      : undefined;

  return (
    <>
      <div className="mb-8 flex flex-col items-center text-center">
        <AppMark className="size-[92px] drop-shadow-[0_14px_22px_rgb(0_90_48/0.35)]" />
        <h1 className="mt-5 text-[36px] font-bold tracking-[-0.025em]">CampusOS</h1>
        <p className="mt-1 text-[17px] text-muted">Sign in to your workspace.</p>
      </div>
      <div className="glass !rounded-[30px] p-5">
        <LoginForm callbackUrl={safeCallbackUrl} />
      </div>
    </>
  );
}
