"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Users, Calendar } from "lucide-react";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassButton } from "@/components/ui/GlassButton";
import { GlassBadge } from "@/components/ui/GlassBadge";
import { listInterviews } from "@/lib/api";
import type { Interview } from "@/types";

export default function DashboardPage() {
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listInterviews()
      .then(setInterviews)
      .catch((e) => setError(e?.message ?? "Failed to load"))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-semibold">Interviews</h2>
        <Link href="/dashboard/create">
          <GlassButton className="flex items-center gap-2">
            <Plus className="w-4 h-4" /> New Interview
          </GlassButton>
        </Link>
      </div>

      {loading && <p className="text-white/50">Loading…</p>}
      {error && (
        <GlassCard className="border-red-400/30">
          <p className="text-red-200">Could not reach the API: {error}</p>
          <p className="text-white/50 text-sm mt-2">
            Is the backend running on {process.env.NEXT_PUBLIC_API_BASE_URL}?
          </p>
        </GlassCard>
      )}

      {!loading && !error && interviews.length === 0 && (
        <GlassCard className="text-center py-16">
          <Calendar className="w-10 h-10 mx-auto text-white/30 mb-4" />
          <p className="text-white/60">No interviews yet.</p>
          <Link href="/dashboard/create">
            <GlassButton className="mt-4">Create your first interview</GlassButton>
          </Link>
        </GlassCard>
      )}

      <div className="grid gap-4">
        {interviews.map((iv) => (
          <Link key={iv.interview_id} href={`/dashboard/${iv.interview_id}`}>
            <GlassCard className="hover:bg-white/[0.14] transition-colors cursor-pointer">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-lg font-medium">{iv.title}</h3>
                  <p className="text-sm text-white/50 mt-1">
                    {iv.candidate.name} · {iv.candidate.email}
                  </p>
                  <div className="flex flex-wrap gap-2 mt-3">
                    {iv.jd_parsed?.required_skills?.slice(0, 5).map((s) => (
                      <GlassBadge key={s}>{s}</GlassBadge>
                    ))}
                  </div>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <GlassBadge status={iv.status}>{iv.status}</GlassBadge>
                  <span className="text-xs text-white/40 flex items-center gap-1">
                    <Users className="w-3 h-3" /> {iv.panel_ids.length} panel
                  </span>
                </div>
              </div>
            </GlassCard>
          </Link>
        ))}
      </div>
    </div>
  );
}
