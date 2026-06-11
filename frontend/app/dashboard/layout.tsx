import Link from "next/link";
import { CalendarClock } from "lucide-react";
import { AuthGuard } from "@/components/AuthGuard";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthGuard>
    <div className="max-w-6xl mx-auto px-6 py-8">
      <header className="flex items-center justify-between mb-10">
        <Link href="/dashboard" className="flex items-center gap-3">
          <div className="bg-blue-500/30 border border-blue-400/30 rounded-xl p-2 backdrop-blur-sm">
            <CalendarClock className="w-6 h-6 text-blue-200" />
          </div>
          <div>
            <h1 className="text-xl font-semibold">AI Interview Scheduler</h1>
            <p className="text-xs text-white/50">Automated panel + slot matching</p>
          </div>
        </Link>
        <nav className="flex items-center gap-4 text-sm text-white/70">
          <Link href="/dashboard" className="hover:text-white transition-colors">
            Interviews
          </Link>
          <Link
            href="/dashboard/panelists"
            className="hover:text-white transition-colors"
          >
            Panel members
          </Link>
        </nav>
      </header>
      {children}
    </div>
    </AuthGuard>
  );
}
