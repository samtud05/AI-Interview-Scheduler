from fastapi import APIRouter, Depends, HTTPException

from app.db import dynamodb as db
from app.deps import get_org_id
from app.models.common import new_id, now_iso
from app.models.interview import (
    Interview,
    InterviewCreate,
    InterviewStatus,
    JDParsed,
    ParseJDRequest,
    StatusUpdate,
)
from app.config import get_settings
from app.services import ai_service, email_service, slot_service, token_service

router = APIRouter()
settings = get_settings()


def _interview_keys(org_id: str, interview_id: str, status: str, created_at: str) -> dict:
    return {
        "PK": f"ORG#{org_id}",
        "SK": f"INTERVIEW#{interview_id}",
        "GSI1PK": f"ORG#{org_id}#STATUS#{status}",
        "GSI1SK": created_at,
    }


@router.post("/parse-jd", response_model=JDParsed)
def parse_jd(body: ParseJDRequest) -> JDParsed:
    try:
        return ai_service.parse_jd(body.jd_text)
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(status_code=502, detail=f"JD parsing failed: {exc}")


@router.post("", response_model=Interview, status_code=201)
def create_interview(body: InterviewCreate, org_id: str = Depends(get_org_id)) -> Interview:
    interview_id = new_id("iv")
    ts = now_iso()
    jd_parsed = body.jd_parsed or ai_service.parse_jd(body.jd_text)
    interview = Interview(
        interview_id=interview_id,
        org_id=org_id,
        title=body.title,
        jd_text=body.jd_text,
        jd_parsed=jd_parsed,
        status=InterviewStatus.DRAFT,
        panel_ids=body.panel_ids,
        candidate=body.candidate,
        date_window=body.date_window,
        created_at=ts,
        updated_at=ts,
    )
    item = {
        **_interview_keys(org_id, interview_id, interview.status.value, ts),
        **interview.model_dump(),
        "status": interview.status.value,
    }
    db.put_item(item)
    return interview


@router.get("")
def list_interviews(
    status: InterviewStatus | None = None, org_id: str = Depends(get_org_id)
) -> dict:
    if status:
        items = db.query_gsi(db.GSI1, "GSI1PK", f"ORG#{org_id}#STATUS#{status.value}")
    else:
        items = db.query_pk(f"ORG#{org_id}", "INTERVIEW#")
    interviews = [_strip_keys(i) for i in items]
    return {"interviews": interviews, "count": len(interviews)}


@router.get("/{interview_id}")
def get_interview(interview_id: str, org_id: str = Depends(get_org_id)) -> dict:
    item = db.get_item(f"ORG#{org_id}", f"INTERVIEW#{interview_id}")
    if not item:
        raise HTTPException(status_code=404, detail="Interview not found")
    return _strip_keys(item)


@router.patch("/{interview_id}/status")
def update_status(
    interview_id: str, body: StatusUpdate, org_id: str = Depends(get_org_id)
) -> dict:
    item = db.get_item(f"ORG#{org_id}", f"INTERVIEW#{interview_id}")
    if not item:
        raise HTTPException(status_code=404, detail="Interview not found")

    ts = now_iso()
    item["status"] = body.status.value
    item["updated_at"] = ts
    item["GSI1PK"] = f"ORG#{org_id}#STATUS#{body.status.value}"
    item["GSI1SK"] = item.get("created_at", ts)

    # Apply optional payload fields (e.g. panel_ids, confirmed_slot, meet_link).
    if body.payload:
        for key in ("panel_ids", "confirmed_slot", "meet_link"):
            if key in body.payload:
                item[key] = body.payload[key]

    db.put_item(item)

    # Audit event
    db.put_item(
        {
            "PK": f"INTERVIEW#{interview_id}",
            "SK": f"EVENT#{ts}#STATUS_CHANGE",
            "event_type": "STATUS_CHANGE",
            "new_status": body.status.value,
            "timestamp": ts,
        }
    )
    return _strip_keys(item)


@router.post("/{interview_id}/launch")
def launch_interview(interview_id: str, org_id: str = Depends(get_org_id)) -> dict:
    interview = db.get_item(f"ORG#{org_id}", f"INTERVIEW#{interview_id}")
    if not interview:
        raise HTTPException(status_code=404, detail="Interview not found")
    if not interview.get("panel_ids"):
        raise HTTPException(status_code=400, detail="Confirm a panel before launching")

    duration = (interview.get("jd_parsed") or {}).get("duration_minutes", 60)
    dw = interview["date_window"]
    slot_pool = slot_service.generate_slot_pool(dw["start"], dw["end"], duration)
    if not slot_pool:
        raise HTTPException(status_code=400, detail="No business-hour slots in date window")

    ts = now_iso()
    interview["slot_pool"] = slot_pool
    interview["status"] = InterviewStatus.AWAITING_SLOTS.value
    interview["updated_at"] = ts
    interview["GSI1PK"] = f"ORG#{org_id}#STATUS#{InterviewStatus.AWAITING_SLOTS.value}"
    interview["GSI1SK"] = interview.get("created_at", ts)
    db.put_item(interview)

    # Build the participant list: candidate + each panelist.
    participants: list[dict] = [
        {
            "user_type": "candidate",
            "user_id": "candidate",
            "name": interview["candidate"]["name"],
            "email": interview["candidate"]["email"],
        }
    ]
    for pid in interview["panel_ids"]:
        p = db.get_item(f"ORG#{org_id}", f"PANELIST#{pid}")
        if p:
            participants.append(
                {
                    "user_type": "panelist",
                    "user_id": pid,
                    "name": p["name"],
                    "email": p["email"],
                }
            )

    sent = []
    for party in participants:
        token = token_service.create_token(
            interview_id=interview_id,
            org_id=org_id,
            user_type=party["user_type"],
            user_id=party["user_id"],
            name=party["name"],
            email=party["email"],
        )
        link = f"{settings.frontend_url}/slot-select/{token}"
        result = email_service.send_slot_request(
            party["email"], party["name"], interview["title"], link
        )
        sent.append({"name": party["name"], "email": party["email"], **result})

    return {
        "status": InterviewStatus.AWAITING_SLOTS.value,
        "participants": len(participants),
        "slots_available": len(slot_pool),
        "invitations": sent,
    }


@router.get("/{interview_id}/slots")
def slots_tracker(interview_id: str, org_id: str = Depends(get_org_id)) -> dict:
    interview = db.get_item(f"ORG#{org_id}", f"INTERVIEW#{interview_id}")
    if not interview:
        raise HTTPException(status_code=404, detail="Interview not found")
    submissions = db.query_pk(f"INTERVIEW#{interview_id}", "SLOT#")
    submitted_ids = {s["user_id"] for s in submissions}
    expected = ["candidate"] + interview.get("panel_ids", [])
    return {
        "interview_id": interview_id,
        "status": interview.get("status"),
        "confirmed_slot": interview.get("confirmed_slot"),
        "expected": expected,
        "submitted": list(submitted_ids),
        "pending": [e for e in expected if e not in submitted_ids],
        "submissions": [
            {"user_id": s["user_id"], "user_type": s.get("user_type"), "slots": s.get("slots")}
            for s in submissions
        ],
    }


def _strip_keys(item: dict) -> dict:
    return {
        k: v
        for k, v in item.items()
        if k not in {"PK", "SK", "GSI1PK", "GSI1SK", "GSI2PK", "GSI2SK"}
    }
