"use client";

// Lightweight client-side auth gate. This is a placeholder until AWS Cognito
// is wired in (planned next phase): it keeps a session in localStorage so the
// dashboard can be gated. Swap login() / getUser() for Cognito calls later.

const KEY = "is_auth_user";

// Demo credentials (placeholder). Replace with Cognito sign-in.
const DEMO_EMAIL = "tudayekar05@gmail.com";
const DEMO_PASSWORD = "admin123";

export interface AuthUser {
  email: string;
  org_id: string;
}

export function login(email: string, password: string): AuthUser {
  if (email.trim().toLowerCase() !== DEMO_EMAIL || password !== DEMO_PASSWORD) {
    throw new Error("Invalid email or password");
  }
  const user: AuthUser = { email: DEMO_EMAIL, org_id: "demo" };
  localStorage.setItem(KEY, JSON.stringify(user));
  return user;
}

export function logout() {
  localStorage.removeItem(KEY);
}

export function getUser(): AuthUser | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(KEY);
  return raw ? (JSON.parse(raw) as AuthUser) : null;
}

export function isAuthenticated(): boolean {
  return getUser() !== null;
}
