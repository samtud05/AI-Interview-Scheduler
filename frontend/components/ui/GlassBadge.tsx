import { cn } from "@/lib/utils";
import type { InterviewStatus } from "@/types";

const statusColors: Record<string, string> = {
  DRAFT: "bg-slate-400/20 text-slate-200 border-slate-300/30",
  PANEL_CONFIRMED: "bg-indigo-400/20 text-indigo-200 border-indigo-300/30",
  AWAITING_SLOTS: "bg-amber-400/20 text-amber-200 border-amber-300/30",
  PARTIAL_SLOTS: "bg-amber-400/20 text-amber-200 border-amber-300/30",
  MATCHING: "bg-purple-400/20 text-purple-200 border-purple-300/30",
  CONFIRMED: "bg-emerald-400/20 text-emerald-200 border-emerald-300/30",
  NO_MATCH: "bg-red-400/20 text-red-200 border-red-300/30",
  CANCELLED: "bg-red-400/20 text-red-200 border-red-300/30",
  COMPLETED: "bg-teal-400/20 text-teal-200 border-teal-300/30",
};

export function GlassBadge({
  children,
  status,
  className,
}: {
  children: React.ReactNode;
  status?: InterviewStatus | string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center px-3 py-1 rounded-full text-xs font-medium border backdrop-blur-sm",
        status ? statusColors[status] ?? statusColors.DRAFT : "bg-white/10 text-white border-white/20",
        className
      )}
    >
      {children}
    </span>
  );
}
