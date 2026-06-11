"use client";

import { useEffect, useState } from "react";
import { UserPlus, X, Mail, Briefcase, Loader2 } from "lucide-react";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassButton } from "@/components/ui/GlassButton";
import { GlassInput } from "@/components/ui/GlassInput";
import { GlassBadge } from "@/components/ui/GlassBadge";
import { listPanelists, createPanelist } from "@/lib/api";
import type { Panelist } from "@/types";

export default function PanelistsPage() {
  const [panelists, setPanelists] = useState<Panelist[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  function refresh() {
    setLoading(true);
    listPanelists()
      .then(setPanelists)
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    refresh();
  }, []);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-semibold">Panel members</h2>
        <GlassButton
          onClick={() => setShowForm((s) => !s)}
          className="flex items-center gap-2"
        >
          {showForm ? <X className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
          {showForm ? "Close" : "Add panel member"}
        </GlassButton>
      </div>

      {showForm && (
        <AddPanelistForm
          onCreated={() => {
            setShowForm(false);
            refresh();
          }}
        />
      )}

      {loading && <p className="text-white/50">Loading…</p>}

      <div className="grid gap-4 md:grid-cols-2">
        {panelists.map((p) => (
          <GlassCard key={p.panelist_id}>
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-medium">{p.name}</h3>
                <p className="text-sm text-white/50 flex items-center gap-1 mt-1">
                  <Briefcase className="w-3 h-3" /> {p.title || "—"}
                </p>
                <p className="text-sm text-white/50 flex items-center gap-1">
                  <Mail className="w-3 h-3" /> {p.email}
                </p>
              </div>
              <GlassBadge>{p.interview_load} active</GlassBadge>
            </div>
            <div className="flex flex-wrap gap-2 mt-3">
              {p.skills.map((s) => (
                <GlassBadge key={s}>{s}</GlassBadge>
              ))}
            </div>
            <p className="text-xs text-white/30 mt-3">
              Calendar: {p.calendar_status.replace("_", " ")}
            </p>
          </GlassCard>
        ))}
      </div>
    </div>
  );
}

function AddPanelistForm({ onCreated }: { onCreated: () => void }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [title, setTitle] = useState("");
  const [skillsText, setSkillsText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      const skills = skillsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      await createPanelist({ name, email, title, skills });
      onCreated();
    } catch (e: any) {
      setError(e?.response?.data?.detail ?? e?.message ?? "Failed to add");
      setBusy(false);
    }
  }

  const valid = name && email;

  return (
    <GlassCard className="mb-6 space-y-4">
      <h3 className="text-lg font-medium">New panel member</h3>
      {error && <p className="text-red-200 text-sm">{error}</p>}
      <div className="grid md:grid-cols-2 gap-4">
        <div>
          <label className="text-sm text-white/60">Full name *</label>
          <GlassInput
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Asha Verma"
          />
        </div>
        <div>
          <label className="text-sm text-white/60">Email *</label>
          <GlassInput
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="asha@example.com"
          />
        </div>
      </div>
      <div>
        <label className="text-sm text-white/60">Title / role</label>
        <GlassInput
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Principal Engineer"
        />
      </div>
      <div>
        <label className="text-sm text-white/60">
          Skills (comma-separated)
        </label>
        <GlassInput
          value={skillsText}
          onChange={(e) => setSkillsText(e.target.value)}
          placeholder="Python, System Design, DynamoDB, AWS"
        />
      </div>
      <div className="flex justify-end">
        <GlassButton onClick={submit} disabled={!valid || busy} className="flex items-center gap-2">
          {busy && <Loader2 className="w-4 h-4 animate-spin" />}
          Save panel member
        </GlassButton>
      </div>
    </GlassCard>
  );
}
