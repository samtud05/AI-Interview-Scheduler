from pydantic import BaseModel, Field


class SlotSubmission(BaseModel):
    token: str
    slots: list[str] = Field(min_length=1)  # UTC ISO 8601 start times
    timezone: str = "UTC"  # IANA tz of the submitter, for display


class TimeSlot(BaseModel):
    start: str  # UTC ISO 8601
    end: str  # UTC ISO 8601
