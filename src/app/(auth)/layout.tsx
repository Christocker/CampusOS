import { ThemeToggle } from "@/components/ui/ThemeToggle";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-center px-5 py-20">
      <div className="absolute right-4 top-[calc(16px+env(safe-area-inset-top))]">
        <ThemeToggle />
      </div>
      <div className="stagger w-full max-w-[400px]">{children}</div>
    </main>
  );
}
