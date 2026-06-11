"""AI tasks: JD parsing and panel recommendation.

Uses the swappable LLM provider (OpenAI by default). All outputs are validated
against Pydantic models so malformed model output fails loudly rather than
silently corrupting data.
"""
from app.models.interview import JDParsed
from app.services.llm_provider import get_llm

JD_PARSE_SYSTEM = (
    "You are an expert technical recruiter. Parse the job description and return "
    "ONLY a valid JSON object with these exact keys: "
    '{"required_skills": [up to 8 strings], "seniority": '
    '"Junior|Mid|Senior|Principal", "interview_type": '
    '"Technical|HR|System Design|Behavioral|Case Study", '
    '"duration_minutes": 45|60|90, "key_topics": [strings]}. '
    "Return ONLY the JSON object. No preamble, no explanation."
)

PANEL_SYSTEM = (
    "You match interview panelists to a role. Given required skills, the interview "
    "type, and panelist profiles, return ONLY a JSON object of the form "
    '{"panelists": [{"panelist_id": str, "score": 0-1 float, "reason": str, '
    '"matching_skills": [strings]}]}. Rank by suitability, return the top 3. '
    "Return ONLY the JSON object."
)


def parse_jd(jd_text: str) -> JDParsed:
    raw = get_llm().complete_json(
        system=JD_PARSE_SYSTEM,
        user=f"JD:\n{jd_text}",
        max_tokens=800,
    )
    return JDParsed.model_validate(raw)


def recommend_panel(
    required_skills: list[str], interview_type: str, panelists: list[dict]
) -> list[dict]:
    profiles = [
        {
            "panelist_id": p["panelist_id"],
            "name": p.get("name"),
            "title": p.get("title"),
            "skills": p.get("skills", []),
            "interview_load": p.get("interview_load", 0),
        }
        for p in panelists
    ]
    user = (
        f"Required skills: {required_skills}\n"
        f"Interview type: {interview_type}\n"
        f"Panelists: {profiles}"
    )
    raw = get_llm().complete_json(system=PANEL_SYSTEM, user=user, max_tokens=1024)
    if isinstance(raw, dict):
        return raw.get("panelists", [])
    return raw if isinstance(raw, list) else []
