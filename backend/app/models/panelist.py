from pydantic import BaseModel, EmailStr, Field


class PanelistCreate(BaseModel):
    name: str
    email: EmailStr
    title: str = ""
    skills: list[str] = Field(default_factory=list)


class PanelistUpdate(BaseModel):
    name: str | None = None
    title: str | None = None
    skills: list[str] | None = None


class Panelist(BaseModel):
    panelist_id: str
    org_id: str
    name: str
    email: EmailStr
    title: str = ""
    skills: list[str] = Field(default_factory=list)
    interview_load: int = 0
    calendar_status: str = "not_connected"  # not_connected | connected | disconnected
    created_at: str
    updated_at: str
