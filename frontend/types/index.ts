export type InterviewStatus =
  | "DRAFT"
  | "PANEL_CONFIRMED"
  | "AWAITING_SLOTS"
  | "PARTIAL_SLOTS"
  | "MATCHING"
  | "CONFIRMED"
  | "NO_MATCH"
  | "CANCELLED"
  | "COMPLETED";

export interface JDParsed {
  required_skills: string[];
  seniority: string;
  interview_type: string;
  duration_minutes: number;
  key_topics: string[];
}

export interface Candidate {
  name: string;
  email: string;
}

export interface DateWindow {
  start: string;
  end: string;
}

export interface Interview {
  interview_id: string;
  org_id: string;
  title: string;
  jd_text: string;
  jd_parsed?: JDParsed;
  status: InterviewStatus;
  panel_ids: string[];
  candidate: Candidate;
  date_window: DateWindow;
  meet_link?: string | null;
  confirmed_slot?: string | null;
  created_at: string;
  updated_at: string;
}

export interface Panelist {
  panelist_id: string;
  org_id: string;
  name: string;
  email: string;
  title: string;
  skills: string[];
  interview_load: number;
  calendar_status: string;
}

export interface PanelRecommendation {
  panelist_id: string;
  score: number;
  reason: string;
  matching_skills: string[];
  name?: string;
  title?: string;
  interview_load?: number;
}
