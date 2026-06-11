from fastapi import APIRouter, Depends, HTTPException

from app.db import dynamodb as db
from app.deps import get_org_id
from app.models.common import new_id, now_iso
from app.models.panelist import Panelist, PanelistCreate, PanelistUpdate
from app.services import ai_service

router = APIRouter()


def _strip_keys(item: dict) -> dict:
    return {
        k: v
        for k, v in item.items()
        if k not in {"PK", "SK", "GSI1PK", "GSI1SK", "GSI2PK", "GSI2SK"}
    }


@router.post("", response_model=Panelist, status_code=201)
def create_panelist(body: PanelistCreate, org_id: str = Depends(get_org_id)) -> Panelist:
    panelist_id = new_id("p")
    ts = now_iso()
    panelist = Panelist(
        panelist_id=panelist_id,
        org_id=org_id,
        name=body.name,
        email=body.email,
        title=body.title,
        skills=body.skills,
        created_at=ts,
        updated_at=ts,
    )
    # Main item
    db.put_item(
        {
            "PK": f"ORG#{org_id}",
            "SK": f"PANELIST#{panelist_id}",
            **panelist.model_dump(),
        }
    )
    # Skill lookup items (GSI2) — one per skill
    for skill in body.skills:
        db.put_item(
            {
                "PK": f"ORG#{org_id}",
                "SK": f"PANELIST#{panelist_id}#SKILL#{skill.lower()}",
                "GSI2PK": f"ORG#{org_id}#SKILL#{skill.lower()}",
                "GSI2SK": panelist_id,
                "panelist_id": panelist_id,
                "skill": skill,
            }
        )
    return panelist


@router.get("")
def list_panelists(org_id: str = Depends(get_org_id)) -> dict:
    items = db.query_pk(f"ORG#{org_id}", "PANELIST#")
    # Filter out skill-index sub-items (they contain "#SKILL#")
    panelists = [_strip_keys(i) for i in items if "#SKILL#" not in i["SK"]]
    return {"panelists": panelists, "count": len(panelists)}


@router.get("/recommend")
def recommend(interview_id: str, org_id: str = Depends(get_org_id)) -> dict:
    interview = db.get_item(f"ORG#{org_id}", f"INTERVIEW#{interview_id}")
    if not interview:
        raise HTTPException(status_code=404, detail="Interview not found")
    jd_parsed = interview.get("jd_parsed") or {}
    panelists = [
        _strip_keys(i)
        for i in db.query_pk(f"ORG#{org_id}", "PANELIST#")
        if "#SKILL#" not in i["SK"]
    ]
    if not panelists:
        return {"recommendations": []}
    recs = ai_service.recommend_panel(
        required_skills=jd_parsed.get("required_skills", []),
        interview_type=jd_parsed.get("interview_type", "Technical"),
        panelists=panelists,
    )
    by_id = {p["panelist_id"]: p for p in panelists}
    for r in recs:
        p = by_id.get(r.get("panelist_id"))
        if p:
            r["name"] = p.get("name")
            r["title"] = p.get("title")
            r["interview_load"] = p.get("interview_load", 0)
    return {"recommendations": recs}


@router.get("/{panelist_id}")
def get_panelist(panelist_id: str, org_id: str = Depends(get_org_id)) -> dict:
    item = db.get_item(f"ORG#{org_id}", f"PANELIST#{panelist_id}")
    if not item:
        raise HTTPException(status_code=404, detail="Panelist not found")
    return _strip_keys(item)


@router.patch("/{panelist_id}", response_model=Panelist)
def update_panelist(
    panelist_id: str, body: PanelistUpdate, org_id: str = Depends(get_org_id)
) -> Panelist:
    item = db.get_item(f"ORG#{org_id}", f"PANELIST#{panelist_id}")
    if not item:
        raise HTTPException(status_code=404, detail="Panelist not found")
    updates = body.model_dump(exclude_none=True)
    item.update(updates)
    item["updated_at"] = now_iso()
    db.put_item(
        {"PK": f"ORG#{org_id}", "SK": f"PANELIST#{panelist_id}", **_strip_keys(item)}
    )
    return Panelist.model_validate(_strip_keys(item))
