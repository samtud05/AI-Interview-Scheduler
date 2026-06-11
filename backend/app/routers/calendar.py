from fastapi import APIRouter

router = APIRouter()


@router.get("/_status")
def status() -> dict:
    # Google Calendar free/busy + event creation are implemented in Phase 3.
    return {"phase": "calendar", "implemented": False}
