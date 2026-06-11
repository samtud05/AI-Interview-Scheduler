"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Mail, User, Calendar, Video, Rocket, Copy, Loader2 } from "lucide-react";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassBadge } from "@/components/ui/GlassBadge";
import { GlassButton } from "@/components/ui/GlassButton";
import {
  getInterview,
  launchInterview,
  getSlotsTracker,
  type LaunchResult,
  type SlotsTracker,
} from "@/lib/api";
import type { Interview } from "@/types";

const TIMELINE = [
  "DRAFT",
  "PANEL_CONFIRMED",
  "AWAITING_SLOTS",
  "MATCHING",
  "CONFIRMED",
];

export default function InterviewDetail() {
  const params = useParams();
  const id = params.id as string;
  const [iv, setIv] = useState<Interview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [launch, setLaunch] = useState<LaunchResult | null>(null);
  const [tracker, setTracker] = useState<SlotsTracker | null>(null);
  const [busy, setBusy] = useState(false);

  function load() {
    getInterview(id)
      .then(setIv)
      .catch((e) => setError(e?.message ?? "Failed to load"));
    getSlotsTracker(id).then(setTracker).catch(() => {});
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function doLaunch() {
    setBusy(true);
    try {
      const res = await launchInterview(id);
      setLaunch(res);
      load();
    } catch (e: any) {
      setError(e?.response?.data?.detail ?? "Launch failed");
    } finally {
      setBusy(false);
    }
  }

  if (error) return <p className="text-red-200">{error}</p>;
  if (!iv) return <p className="text-white/50">Loading…</p>;

  const currentIdx = TIMELINE.indexOf(iv.status);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold">{iv.title}</h2>
          <p className="text-white/50 text-sm mt-1">{iv.interview_id}</p>
        </div>
        <GlassBadge status={iv.status}>{iv.status}</GlassBadge>
      </div>

      {/* Timeline */}
      <GlassCard>
        <div className="flex items-center justify-between">
          {TIMELINE.map((s, i) => (
            <div key={s} className="flex-1 flex flex-col items-center">
              <div
                className={`w-3 h-3 rounded-full ${
                  i <= currentIdx ? "bg-emerald-400" : "bg-white/20"
                }`}
              />
              <span
                className={`text-[10px] mt-2 ${
                  i <= currentIdx ? "text-white/80" : "text-white/30"
                }`}
              >
                {s}
              </span>
            </div>
          ))}
        </div>
      </GlassCard>

      <div className="grid grid-cols-2 gap-4">
        <GlassCard>
          <h3 className="font-medium mb-3 flex items-center gap-2">
            <User className="w-4 h-4" /> Candidate
          </h3>
          <p>{iv.candidate.name}</p>
          <p className="text-white/50 text-sm flex items-center gap-1 mt-1">
            <Mail className="w-3 h-3" /> {iv.candidate.email}
          </p>
        </GlassCard>

        <GlassCard>
          <h3 className="font-medium mb-3 flex items-center gap-2">
            <Calendar className="w-4 h-4" /> Date window
          </h3>
          <p>
            {iv.date_window.start} → {iv.date_window.end}
          </p>
          <p className="text-white/50 text-sm mt-1">
            {iv.jd_parsed?.interview_type} · {iv.jd_parsed?.duration_minutes} min
          </p>
        </GlassCard>
      </div>

      <GlassCard>
        <h3 className="font-medium mb-3">Required skills</h3>
        <div className="flex flex-wrap gap-2">
          {iv.jd_parsed?.required_skills.map((s) => (
            <GlassBadge key={s}>{s}</GlassBadge>
          ))}
        </div>
      </GlassCard>

      {/* Launch / slot collection */}
      {(iv.status === "PANEL_CONFIRMED" ||
        iv.status === "AWAITING_SLOTS" ||
        iv.status === "PARTIAL_SLOTS") && (
        <GlassCard>
          <div className="flex items-center justify-between">
            <h3 className="font-medium flex items-center gap-2">
              <Rocket className="w-4 h-4" /> Slot collection
            </h3>
            {iv.status === "PANEL_CONFIRMED" && (
              <GlassButton onClick={doLaunch} disabled={busy} className="flex items-center gap-2">
                {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                Launch & send slot requests
              </GlassButton>
            )}
          </div>

          {tracker && iv.status !== "PANEL_CONFIRMED" && (
            <div className="mt-4 text-sm">
              <p className="text-white/60">
                Submitted: {tracker.submitted.length}/{tracker.expected.length}
              </p>
              {tracker.pending.length > 0 && (
                <p className="text-amber-200/80 mt-1">
                  Waiting on: {tracker.pending.join(", ")}
                </p>
              )}
            </div>
          )}

          {launch && (
            <div className="mt-4 space-y-2">
              <p className="text-xs text-white/40">
                Email is in console mode (SES not configured). Use these links to test the
                candidate/panelist flow:
              </p>
              {launch.invitations.map((inv) => (
                <div
                  key={inv.email}
                  className="flex items-center justify-between gap-2 bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-xs"
                >
                  <span className="text-white/70">{inv.name}</span>
                  <button
                    onClick={() => navigator.clipboard.writeText(inv.link)}
                    className="flex items-center gap-1 text-blue-300 hover:text-blue-200"
                  >
                    <Copy className="w-3 h-3" /> copy link
                  </button>
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      )}

      <GlassCard>
        <h3 className="font-medium mb-3 flex items-center gap-2">
          <Video className="w-4 h-4" /> Meeting
        </h3>
        {iv.meet_link ? (
          <a
            href={iv.meet_link}
            target="_blank"
            rel="noreferrer"
            className="text-blue-300 underline"
          >
            {iv.meet_link}
          </a>
        ) : (
          <p className="text-white/40 text-sm">
            Meet link will appear here once a slot is confirmed.
          </p>
        )}
      </GlassCard>
    </div>
  );
}
