from fastapi import APIRouter

router = APIRouter()


@router.get("/_status")
def status() -> dict:
    return {"phase": "webhooks", "implemented": False}
