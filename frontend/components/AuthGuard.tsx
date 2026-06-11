"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { getUser, isAuthenticated, logout, type AuthUser } from "@/lib/auth";

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    if (!isAuthenticated()) {
      router.replace("/login");
      return;
    }
    setUser(getUser());
    setReady(true);
  }, [router]);

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center text-white/40">
        Loading…
      </div>
    );
  }

  return (
    <>
      <div className="max-w-6xl mx-auto px-6 pt-4 flex justify-end">
        <button
          onClick={() => {
            logout();
            router.replace("/login");
          }}
          className="text-sm text-white/50 hover:text-white flex items-center gap-1 transition-colors"
        >
          {user?.email} <LogOut className="w-3.5 h-3.5 ml-1" />
        </button>
      </div>
      {children}
    </>
  );
}
