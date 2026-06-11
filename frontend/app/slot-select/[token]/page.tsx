"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { CalendarClock, Check, Clock, AlertCircle, CheckCircle2 } from "lucide-react";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassButton } from "@/components/ui/GlassButton";
import { getSlotContext, submitSlots, type SlotContext } from "@/lib/api";

const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;

function fmtDay(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: tz,
  });
}
function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
    timeZone: tz,
  });
}

export default function SlotSelectPage() {
  const { token } = useParams<{ token: string }>();
  const [ctx, setCtx] = useState<SlotContext | null>(null);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<string[]>([]);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getSlotContext(token)
      .then(setCtx)
      .catch((e) => setError(e?.response?.data?.detail ?? "Could not load this link"))
      .finally(() => setLoading(false));
  }, [token]);

  const grouped = useMemo(() => {
    const map: Record<string, string[]> = {};
    (ctx?.slots ?? []).forEach((s) => {
      const day = fmtDay(s);
      (map[day] ||= []).push(s);
    });
    return map;
  }, [ctx]);

  function toggle(slot: string) {
    setSelected((prev) =>
      prev.includes(slot)
        ? prev.filter((s) => s !== slot)
        : prev.length < 3
        ? [...prev, slot]
        : prev
    );
  }

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      await submitSlots(token, selected, tz);
      setDone(true);
    } catch (e: any) {
      setError(e?.response?.data?.detail ?? "Submission failed");
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen flex items-start justify-center px-4 py-10">
      <div className="w-full max-w-lg">
        <div className="flex items-center gap-2 mb-6 text-white/80">
          <CalendarClock className="w-5 h-5 text-blue-300" />
          <span className="font-semibold">AI Interview Scheduler</span>
        </div>

        {loading && <GlassCard>Loading…</GlassCard>}

        {!loading && error && (
          <GlassCard className="border-red-400/30">
            <div className="flex items-center gap-2 text-red-200">
              <AlertCircle className="w-5 h-5" /> {error}
            </div>
          </GlassCard>
        )}

        {!loading && ctx?.status === "expired" && (
          <StateCard
            icon={<AlertCircle className="w-10 h-10 text-amber-300" />}
            title="This link has expired"
            subtitle="Slot selection links are valid for 72 hours. Please contact the recruiter for a new link."
          />
        )}

        {!loading && ctx?.status === "already_submitted" && (
          <StateCard
            icon={<CheckCircle2 className="w-10 h-10 text-emerald-300" />}
            title="You've already submitted"
            subtitle="Thanks! Your slots are recorded. You'll hear back shortly."
          />
        )}

        {!loading && done && (
          <StateCard
            icon={<CheckCircle2 className="w-10 h-10 text-emerald-300" />}
            title="Slots submitted!"
            subtitle="Thanks for picking your times. You'll receive a calendar invite once everyone has responded."
          />
        )}

        {!loading && !done && ctx?.status === "open" && (
          <GlassCard className="space-y-5">
            <div>
              <h1 className="text-xl font-semibold">Hi {ctx.name},</h1>
              <p className="text-white/60 text-sm mt-1">
                Pick <strong>exactly 3</strong> times that work for your{" "}
                {ctx.duration_minutes}-min interview — <em>{ctx.interview_title}</em>.
              </p>
              <p className="text-white/40 text-xs mt-1">Times shown in your timezone ({tz}).</p>
            </div>

            {Object.entries(grouped).map(([day, slots]) => (
              <div key={day}>
                <p className="text-sm text-white/50 mb-2">{day}</p>
                <div className="grid grid-cols-3 gap-2">
                  {slots.map((s) => {
                    const isSel = selected.includes(s);
                    return (
                      <button
                        key={s}
                        onClick={() => toggle(s)}
                        className={`rounded-xl px-3 py-3 text-sm border flex items-center justify-center gap-1 transition-colors ${
                          isSel
                            ? "bg-emerald-500/20 border-emerald-400/50 text-white"
                            : "bg-white/5 border-white/15 text-white/80 hover:bg-white/10"
                        }`}
                      >
                        {isSel ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Clock className="w-3.5 h-3.5 opacity-50" />
                        )}
                        {fmtTime(s)}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

            {error && <p className="text-red-200 text-sm">{error}</p>}

            <div className="sticky bottom-0 pt-2">
              <GlassButton
                onClick={submit}
                disabled={selected.length !== 3 || busy}
                className="w-full"
              >
                {busy
                  ? "Submitting…"
                  : `Submit ${selected.length}/3 selected`}
              </GlassButton>
            </div>
          </GlassCard>
        )}
      </div>
    </div>
  );
}

function StateCard({
  icon,
  title,
  subtitle,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
}) {
  return (
    <GlassCard className="text-center py-12">
      <div className="flex justify-center mb-4">{icon}</div>
      <h1 className="text-xl font-semibold">{title}</h1>
      <p className="text-white/60 text-sm mt-2 max-w-sm mx-auto">{subtitle}</p>
    </GlassCard>
  );
}
