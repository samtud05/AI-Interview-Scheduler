from fastapi import APIRouter, HTTPException

from app.db import dynamodb as db
from app.models.common import now_iso
from app.models.interview import InterviewStatus
from app.models.slot import SlotSubmission
from app.services import email_service, slot_service, token_service

router = APIRouter()


@router.get("/{token}")
def get_slot_context(token: str) -> dict:
    """Public: returns everything the slot-select page needs to render."""
    t = token_service.get_token(token)
    if not t:
        raise HTTPException(status_code=404, detail="Invalid or unknown link")
    if t.get("expired"):
        return {"status": "expired"}
    if t.get("used"):
        existing = db.get_item(
            f"INTERVIEW#{t['interview_id']}", f"SLOT#{t['user_type']}#{t['user_id']}"
        )
        return {
            "status": "already_submitted",
            "name": t["name"],
            "submitted_slots": existing.get("slots") if existing else [],
        }

    interview = db.get_item(f"ORG#{t['org_id']}", f"INTERVIEW#{t['interview_id']}")
    if not interview:
        raise HTTPException(status_code=404, detail="Interview not found")

    return {
        "status": "open",
        "name": t["name"],
        "user_type": t["user_type"],
        "interview_title": interview["title"],
        "duration_minutes": (interview.get("jd_parsed") or {}).get("duration_minutes", 60),
        "slots": interview.get("slot_pool", []),
    }


@router.post("/submit")
def submit_slots(body: SlotSubmission) -> dict:
    t = token_service.get_token(body.token)
    if not t:
        raise HTTPException(status_code=404, detail="Invalid or unknown link")
    if t.get("expired"):
        raise HTTPException(status_code=410, detail="This link has expired")

    interview_id = t["interview_id"]
    org_id = t["org_id"]

    # Idempotent: if already submitted, return existing rather than error.
    existing = db.get_item(
        f"INTERVIEW#{interview_id}", f"SLOT#{t['user_type']}#{t['user_id']}"
    )
    if t.get("used") and existing:
        return {"status": "already_submitted", "slots": existing.get("slots")}

    if len(body.slots) != 3:
        raise HTTPException(status_code=400, detail="Please select exactly 3 slots")

    db.put_item(
        {
            "PK": f"INTERVIEW#{interview_id}",
            "SK": f"SLOT#{t['user_type']}#{t['user_id']}",
            "interview_id": interview_id,
            "user_type": t["user_type"],
            "user_id": t["user_id"],
            "name": t["name"],
            "slots": body.slots,
            "timezone": body.timezone,
            "submitted_at": now_iso(),
        }
    )
    token_service.mark_used(body.token)

    matched = _check_and_match(org_id, interview_id)
    return {"status": "submitted", "slots": body.slots, "match": matched}


def _check_and_match(org_id: str, interview_id: str) -> dict:
    """If all participants have submitted, run strict intersection matching."""
    interview = db.get_item(f"ORG#{org_id}", f"INTERVIEW#{interview_id}")
    if not interview:
        return {"matched": False}

    submissions = db.query_pk(f"INTERVIEW#{interview_id}", "SLOT#")
    expected = ["candidate"] + interview.get("panel_ids", [])
    submitted_ids = {s["user_id"] for s in submissions}

    ts = now_iso()
    if not set(expected).issubset(submitted_ids):
        # Still waiting on some parties.
        interview["status"] = InterviewStatus.PARTIAL_SLOTS.value
        interview["updated_at"] = ts
        interview["GSI1PK"] = f"ORG#{org_id}#STATUS#{InterviewStatus.PARTIAL_SLOTS.value}"
        interview["GSI1SK"] = interview.get("created_at", ts)
        db.put_item(interview)
        return {"matched": False, "waiting_on": [e for e in expected if e not in submitted_ids]}

    match = slot_service.find_match(submissions)
    new_status = (
        InterviewStatus.CONFIRMED.value if match else InterviewStatus.NO_MATCH.value
    )
    interview["status"] = new_status
    interview["confirmed_slot"] = match
    interview["updated_at"] = ts
    interview["GSI1PK"] = f"ORG#{org_id}#STATUS#{new_status}"
    interview["GSI1SK"] = interview.get("created_at", ts)
    db.put_item(interview)

    db.put_item(
        {
            "PK": f"INTERVIEW#{interview_id}",
            "SK": f"EVENT#{ts}#MATCH",
            "event_type": "MATCH",
            "matched_slot": match,
            "result": new_status,
            "timestamp": ts,
        }
    )

    # On a successful match, email confirmation to all parties.
    if match:
        title = interview["title"]
        recipients = [(interview["candidate"]["name"], interview["candidate"]["email"])]
        for pid in interview.get("panel_ids", []):
            p = db.get_item(f"ORG#{org_id}", f"PANELIST#{pid}")
            if p:
                recipients.append((p["name"], p["email"]))
        for name, email in recipients:
            email_service.send_confirmation(
                email, name, title, match, interview.get("meet_link")
            )

    return {"matched": bool(match), "slot": match, "status": new_status}
