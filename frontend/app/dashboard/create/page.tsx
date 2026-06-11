"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles, Check, ChevronRight, Loader2 } from "lucide-react";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassButton } from "@/components/ui/GlassButton";
import { GlassInput, GlassTextarea } from "@/components/ui/GlassInput";
import { GlassBadge } from "@/components/ui/GlassBadge";
import {
  parseJD,
  createInterview,
  recommendPanel,
  updateStatus,
} from "@/lib/api";
import type { JDParsed, PanelRecommendation } from "@/types";

const steps = ["Job Details", "Panel Suggestion", "Review & Launch"];

export default function CreateWizard() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // form state
  const [title, setTitle] = useState("");
  const [candidateName, setCandidateName] = useState("");
  const [candidateEmail, setCandidateEmail] = useState("");
  const [jdText, setJdText] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");

  const [parsed, setParsed] = useState<JDParsed | null>(null);
  const [interviewId, setInterviewId] = useState<string | null>(null);
  const [recs, setRecs] = useState<PanelRecommendation[]>([]);
  const [selected, setSelected] = useState<string[]>([]);

  async function handleStep1() {
    setError(null);
    setBusy(true);
    try {
      const jd = await parseJD(jdText);
      setParsed(jd);
      const interview = await createInterview({
        title,
        jd_text: jdText,
        candidate: { name: candidateName, email: candidateEmail },
        date_window: { start, end },
        jd_parsed: jd,
      });
      setInterviewId(interview.interview_id);
      const recommendations = await recommendPanel(interview.interview_id);
      setRecs(recommendations);
      setStep(1);
    } catch (e: any) {
      setError(e?.response?.data?.detail ?? e?.message ?? "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  function toggle(id: string) {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  async function launch() {
    if (!interviewId) return;
    setBusy(true);
    setError(null);
    try {
      await updateStatus(interviewId, "PANEL_CONFIRMED", {
        panel_ids: selected,
      });
      router.push(`/dashboard/${interviewId}`);
    } catch (e: any) {
      setError(e?.response?.data?.detail ?? e?.message ?? "Failed to launch");
      setBusy(false);
    }
  }

  const canStep1 =
    title && candidateName && candidateEmail && jdText && start && end;

  return (
    <div className="max-w-3xl mx-auto">
      {/* Stepper */}
      <div className="flex items-center gap-2 mb-8">
        {steps.map((label, i) => (
          <div key={label} className="flex items-center gap-2">
            <div
              className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-sm border ${
                i === step
                  ? "bg-blue-500/30 border-blue-400/40 text-white"
                  : i < step
                  ? "bg-emerald-500/20 border-emerald-400/30 text-emerald-100"
                  : "bg-white/5 border-white/10 text-white/40"
              }`}
            >
              {i < step ? <Check className="w-3.5 h-3.5" /> : <span>{i + 1}</span>}
              {label}
            </div>
            {i < steps.length - 1 && (
              <ChevronRight className="w-4 h-4 text-white/30" />
            )}
          </div>
        ))}
      </div>

      {error && (
        <GlassCard className="border-red-400/30 mb-4">
          <p className="text-red-200 text-sm">{error}</p>
        </GlassCard>
      )}

      {/* Step 1 */}
      {step === 0 && (
        <GlassCard className="space-y-4">
          <h2 className="text-xl font-semibold mb-2">Job Details</h2>
          <div>
            <label className="text-sm text-white/60">Role title</label>
            <GlassInput
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Senior Backend Engineer"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm text-white/60">Candidate name</label>
              <GlassInput
                value={candidateName}
                onChange={(e) => setCandidateName(e.target.value)}
                placeholder="Jane Doe"
              />
            </div>
            <div>
              <label className="text-sm text-white/60">Candidate email</label>
              <GlassInput
                type="email"
                value={candidateEmail}
                onChange={(e) => setCandidateEmail(e.target.value)}
                placeholder="jane@example.com"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm text-white/60">Window start</label>
              <GlassInput
                type="date"
                value={start}
                onChange={(e) => setStart(e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm text-white/60">Window end</label>
              <GlassInput
                type="date"
                value={end}
                onChange={(e) => setEnd(e.target.value)}
              />
            </div>
          </div>
          <div>
            <label className="text-sm text-white/60">Job description</label>
            <GlassTextarea
              rows={8}
              value={jdText}
              onChange={(e) => setJdText(e.target.value)}
              placeholder="Paste the full job description here…"
            />
          </div>
          <div className="flex justify-end">
            <GlassButton
              onClick={handleStep1}
              disabled={!canStep1 || busy}
              className="flex items-center gap-2"
            >
              {busy ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              Parse JD & Suggest Panel
            </GlassButton>
          </div>
        </GlassCard>
      )}

      {/* Step 2 */}
      {step === 1 && (
        <div className="space-y-4">
          <GlassCard>
            <h2 className="text-xl font-semibold mb-3">Parsed requirements</h2>
            <div className="flex flex-wrap gap-2">
              {parsed?.required_skills.map((s) => (
                <GlassBadge key={s}>{s}</GlassBadge>
              ))}
            </div>
            <p className="text-sm text-white/50 mt-3">
              {parsed?.seniority} · {parsed?.interview_type} ·{" "}
              {parsed?.duration_minutes} min
            </p>
          </GlassCard>

          <GlassCard>
            <h2 className="text-xl font-semibold mb-3">
              AI-recommended panel{" "}
              <span className="text-sm font-normal text-white/40">
                (select who to include)
              </span>
            </h2>
            {recs.length === 0 && (
              <p className="text-white/50 text-sm">
                No recommendations returned (add panelists or check OpenAI key).
              </p>
            )}
            <div className="grid gap-3">
              {recs.map((r) => {
                const isSel = selected.includes(r.panelist_id);
                return (
                  <button
                    key={r.panelist_id}
                    onClick={() => toggle(r.panelist_id)}
                    className={`text-left rounded-xl p-4 border transition-colors ${
                      isSel
                        ? "bg-emerald-500/15 border-emerald-400/40"
                        : "bg-white/5 border-white/15 hover:bg-white/10"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">
                          {r.name ?? r.panelist_id}{" "}
                          <span className="text-white/40 text-sm">
                            {r.title}
                          </span>
                        </p>
                        <p className="text-sm text-white/60 mt-1">{r.reason}</p>
                        <div className="flex gap-2 mt-2">
                          {r.matching_skills?.map((s) => (
                            <GlassBadge key={s}>{s}</GlassBadge>
                          ))}
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-2xl font-semibold text-emerald-200">
                          {Math.round((r.score ?? 0) * 100)}%
                        </span>
                        {isSel && (
                          <Check className="w-5 h-5 text-emerald-300 ml-auto mt-1" />
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </GlassCard>

          <div className="flex justify-between">
            <GlassButton variant="ghost" onClick={() => setStep(0)}>
              Back
            </GlassButton>
            <GlassButton onClick={() => setStep(2)} disabled={selected.length === 0}>
              Review ({selected.length} selected)
            </GlassButton>
          </div>
        </div>
      )}

      {/* Step 3 */}
      {step === 2 && (
        <GlassCard className="space-y-4">
          <h2 className="text-xl font-semibold">Review & Launch</h2>
          <div className="space-y-2 text-sm">
            <Row label="Role" value={title} />
            <Row label="Candidate" value={`${candidateName} · ${candidateEmail}`} />
            <Row label="Window" value={`${start} → ${end}`} />
            <Row label="Panel" value={`${selected.length} panelist(s)`} />
            <Row
              label="Type"
              value={`${parsed?.interview_type} · ${parsed?.duration_minutes} min`}
            />
          </div>
          <div className="flex justify-between pt-2">
            <GlassButton variant="ghost" onClick={() => setStep(1)}>
              Back
            </GlassButton>
            <GlassButton onClick={launch} disabled={busy}>
              {busy ? "Confirming…" : "Confirm Panel"}
            </GlassButton>
          </div>
        </GlassCard>
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between border-b border-white/10 py-2">
      <span className="text-white/50">{label}</span>
      <span className="text-white/90">{value}</span>
    </div>
  );
}
