import { cn } from "@/lib/utils";

type Variant = "primary" | "ghost" | "danger";

const variants: Record<Variant, string> = {
  primary:
    "bg-blue-500/80 hover:bg-blue-500/90 text-white border border-blue-400/30",
  ghost:
    "bg-white/5 hover:bg-white/10 text-white border border-white/20",
  danger:
    "bg-red-500/70 hover:bg-red-500/85 text-white border border-red-400/30",
};

interface Props extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
}

export function GlassButton({
  variant = "primary",
  className,
  children,
  ...props
}: Props) {
  return (
    <button
      className={cn(
        "backdrop-blur-sm rounded-xl px-6 py-3 font-medium transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed",
        variants[variant],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}
