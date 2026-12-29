import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";
import { Spinner } from "@/components/ui/Spinner";
import { Icon, type IconName } from "@/components/ui/Icon";

type Variant = "primary" | "secondary" | "danger";
type Size = "sm" | "md" | "lg";

const variants: Record<Variant, string> = {
  primary:
    "bg-gradient-to-b from-[#0B8A4B] to-[#00663A] text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.35),inset_0_0_0_0.5px_rgb(255_255_255/0.16),0_8px_18px_-8px_rgb(0_90_48/0.7)]",
  secondary: "bg-ink/[0.08] text-ink",
  danger: "bg-danger/[0.12] text-danger",
};

const sizes: Record<Size, string> = {
  sm: "h-10 px-4 text-[15px]",
  md: "h-12 px-5 text-base",
  lg: "h-[52px] px-6 text-[17px]",
};

export function buttonClass(variant: Variant = "primary", size: Size = "md", className?: string) {
  return cn(
    "press inline-flex select-none items-center justify-center gap-1.5 rounded-full font-semibold disabled:pointer-events-none disabled:opacity-45",
    variants[variant],
    sizes[size],
    className,
  );
}

export const Button = forwardRef<
  HTMLButtonElement,
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size; loading?: boolean }
>(function Button({ variant, size, loading, className, children, disabled, ...props }, ref) {
  return (
    <button ref={ref} className={buttonClass(variant, size, className)} disabled={disabled || loading} {...props}>
      {loading && <Spinner />}
      {children}
    </button>
  );
});

/** Shared look for round glass buttons, usable on links too. */
export const roundClass =
  "glass press inline-flex size-11 shrink-0 items-center justify-center !rounded-full text-ink disabled:opacity-45";

/** Small round button used inside rows. */
export function RowButton({
  icon,
  label,
  busy,
  tone = "default",
  ...props
}: Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className" | "children"> & {
  icon: IconName;
  label: string;
  busy?: boolean;
  tone?: "default" | "danger" | "success";
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        "press relative flex size-9 shrink-0 items-center justify-center rounded-full after:absolute after:-inset-1 disabled:opacity-40",
        tone === "danger" && "bg-danger/[0.12] text-danger",
        tone === "success" && "bg-success/[0.14] text-success",
        tone === "default" && "bg-ink/[0.07] text-muted",
      )}
      {...props}
    >
      {busy ? <Spinner /> : <Icon name={icon} className="size-[18px]" />}
    </button>
  );
}
