from enum import Enum

from pydantic import BaseModel, EmailStr, Field


class InterviewStatus(str, Enum):
    DRAFT = "DRAFT"
    PANEL_CONFIRMED = "PANEL_CONFIRMED"
    AWAITING_SLOTS = "AWAITING_SLOTS"
    PARTIAL_SLOTS = "PARTIAL_SLOTS"
    MATCHING = "MATCHING"
    CONFIRMED = "CONFIRMED"
    NO_MATCH = "NO_MATCH"
    CANCELLED = "CANCELLED"
    COMPLETED = "COMPLETED"


class JDParsed(BaseModel):
    required_skills: list[str] = Field(default_factory=list)
    seniority: str = "Mid"
    interview_type: str = "Technical"
    duration_minutes: int = 60
    key_topics: list[str] = Field(default_factory=list)


class Candidate(BaseModel):
    name: str
    email: EmailStr


class DateWindow(BaseModel):
    start: str  # YYYY-MM-DD
    end: str  # YYYY-MM-DD


class ParseJDRequest(BaseModel):
    jd_text: str = Field(min_length=1)


class InterviewCreate(BaseModel):
    title: str
    jd_text: str
    candidate: Candidate
    date_window: DateWindow
    jd_parsed: JDParsed | None = None
    panel_ids: list[str] = Field(default_factory=list)


class StatusUpdate(BaseModel):
    status: InterviewStatus
    payload: dict | None = None


class Interview(BaseModel):
    interview_id: str
    org_id: str
    title: str
    jd_text: str
    jd_parsed: JDParsed | None = None
    status: InterviewStatus = InterviewStatus.DRAFT
    panel_ids: list[str] = Field(default_factory=list)
    candidate: Candidate
    date_window: DateWindow
    meet_link: str | None = None
    confirmed_slot: str | None = None
    created_by: str = "admin@demo.com"
    created_at: str
    updated_at: str
