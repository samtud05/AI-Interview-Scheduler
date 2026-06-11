"""Slot-pool generation and matching.

The candidate and all panelists choose from the SAME pool of candidate slots so
that a strict intersection can actually succeed. In a later phase this pool will
be derived from the Google Calendar free/busy intersection of all panelists;
for now it is generated from the date window using business-hours defaults.
"""
from datetime import datetime, timedelta, timezone

# Defaults (UTC). Replaced by free/busy-derived availability in a later phase.
BUSINESS_START_HOUR = 9
BUSINESS_END_HOUR = 17  # last slot starts before this
SLOT_STEP_MINUTES = 60


def generate_slot_pool(date_start: str, date_end: str, duration_minutes: int) -> list[str]:
    """Return a list of UTC ISO 8601 slot start times across business days."""
    start = datetime.strptime(date_start, "%Y-%m-%d").replace(tzinfo=timezone.utc)
    end = datetime.strptime(date_end, "%Y-%m-%d").replace(tzinfo=timezone.utc)

    slots: list[str] = []
    day = start
    while day.date() <= end.date():
        if day.weekday() < 5:  # Mon-Fri
            hour = BUSINESS_START_HOUR
            while hour <= BUSINESS_END_HOUR - 1:
                slot = day.replace(hour=hour, minute=0, second=0, microsecond=0)
                # ensure the interview fits before business end
                if (slot + timedelta(minutes=duration_minutes)).hour <= BUSINESS_END_HOUR:
                    slots.append(slot.strftime("%Y-%m-%dT%H:%M:%SZ"))
                hour += SLOT_STEP_MINUTES // 60
        day += timedelta(days=1)
    return slots


def find_match(submissions: list[dict]) -> str | None:
    """Strict intersection: a slot chosen by EVERY submitter.

    Returns the earliest common slot, or None if there is no slot shared by all.
    """
    if not submissions:
        return None
    sets = [set(s.get("slots", [])) for s in submissions]
    common = set.intersection(*sets) if sets else set()
    if not common:
        return None
    return sorted(common)[0]
