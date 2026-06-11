import axios from "axios";
import type {
  Interview,
  JDParsed,
  Panelist,
  PanelRecommendation,
} from "@/types";

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080",
  headers: { "Content-Type": "application/json" },
});

export async function listInterviews(status?: string): Promise<Interview[]> {
  const { data } = await api.get("/api/v1/interviews", {
    params: status ? { status } : {},
  });
  return data.interviews;
}

export async function getInterview(id: string): Promise<Interview> {
  const { data } = await api.get(`/api/v1/interviews/${id}`);
  return data;
}

export async function parseJD(jd_text: string): Promise<JDParsed> {
  const { data } = await api.post("/api/v1/interviews/parse-jd", { jd_text });
  return data;
}

export interface CreateInterviewInput {
  title: string;
  jd_text: string;
  candidate: { name: string; email: string };
  date_window: { start: string; end: string };
  jd_parsed?: JDParsed;
  panel_ids?: string[];
}

export async function createInterview(
  input: CreateInterviewInput
): Promise<Interview> {
  const { data } = await api.post("/api/v1/interviews", input);
  return data;
}

export async function updateStatus(
  id: string,
  status: string,
  payload?: Record<string, unknown>
): Promise<Interview> {
  const { data } = await api.patch(`/api/v1/interviews/${id}/status`, {
    status,
    payload,
  });
  return data;
}

export async function listPanelists(): Promise<Panelist[]> {
  const { data } = await api.get("/api/v1/panelists");
  return data.panelists;
}

export interface CreatePanelistInput {
  name: string;
  email: string;
  title: string;
  skills: string[];
}

export async function createPanelist(
  input: CreatePanelistInput
): Promise<Panelist> {
  const { data } = await api.post("/api/v1/panelists", input);
  return data;
}

export async function recommendPanel(
  interviewId: string
): Promise<PanelRecommendation[]> {
  const { data } = await api.get("/api/v1/panelists/recommend", {
    params: { interview_id: interviewId },
  });
  return data.recommendations;
}

export interface LaunchResult {
  status: string;
  participants: number;
  slots_available: number;
  invitations: {
    name: string;
    email: string;
    link: string;
    sent: boolean;
    channel: string;
  }[];
}

export async function launchInterview(id: string): Promise<LaunchResult> {
  const { data } = await api.post(`/api/v1/interviews/${id}/launch`);
  return data;
}

export interface SlotsTracker {
  status: string;
  confirmed_slot?: string | null;
  expected: string[];
  submitted: string[];
  pending: string[];
}

export async function getSlotsTracker(id: string): Promise<SlotsTracker> {
  const { data } = await api.get(`/api/v1/interviews/${id}/slots`);
  return data;
}

export interface SlotContext {
  status: "open" | "expired" | "already_submitted";
  name?: string;
  user_type?: string;
  interview_title?: string;
  duration_minutes?: number;
  slots?: string[];
  submitted_slots?: string[];
}

export async function getSlotContext(token: string): Promise<SlotContext> {
  const { data } = await api.get(`/api/v1/slots/${token}`);
  return data;
}

export async function submitSlots(
  token: string,
  slots: string[],
  timezone: string
): Promise<{ status: string; match?: any }> {
  const { data } = await api.post(`/api/v1/slots/submit`, {
    token,
    slots,
    timezone,
  });
  return data;
}

export default api;
