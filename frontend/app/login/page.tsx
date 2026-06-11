"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarClock, Lock, Loader2 } from "lucide-react";
import { GlassCard } from "@/components/ui/GlassCard";
import { GlassButton } from "@/components/ui/GlassButton";
import { GlassInput } from "@/components/ui/GlassInput";
import { login } from "@/lib/auth";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      login(email, password);
      router.push("/dashboard");
    } catch (err: any) {
      setError(err?.message ?? "Login failed");
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-6">
      <GlassCard className="w-full max-w-md">
        <div className="flex flex-col items-center mb-8">
          <div className="bg-blue-500/30 border border-blue-400/30 rounded-2xl p-3 backdrop-blur-sm mb-4">
            <CalendarClock className="w-8 h-8 text-blue-200" />
          </div>
          <h1 className="text-2xl font-semibold">AI Interview Scheduler</h1>
          <p className="text-sm text-white/50 mt-1">Sign in to your workspace</p>
        </div>

        <form onSubmit={submit} className="space-y-4">
          {error && (
            <div className="bg-red-500/15 border border-red-400/30 rounded-xl px-4 py-3 text-sm text-red-200">
              {error}
            </div>
          )}
          <div>
            <label className="text-sm text-white/60">Email</label>
            <GlassInput
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@demo.com"
              autoComplete="username"
            />
          </div>
          <div>
            <label className="text-sm text-white/60">Password</label>
            <GlassInput
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
            />
          </div>
          <GlassButton
            type="submit"
            disabled={busy}
            className="w-full flex items-center justify-center gap-2"
          >
            {busy ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Lock className="w-4 h-4" />
            )}
            Sign in
          </GlassButton>
        </form>

        <p className="text-xs text-white/30 mt-6 text-center">
          Demo login — <code>tudayekar05@gmail.com</code> / <code>admin123</code>
          <br />
          (placeholder auth; AWS Cognito wiring is the next phase)
        </p>
      </GlassCard>
    </div>
  );
}
