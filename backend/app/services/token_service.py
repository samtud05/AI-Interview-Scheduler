"""One-time tokenized links for candidate/panelist slot selection.

Tokens are stored in DynamoDB with a 72h TTL. Because DynamoDB TTL deletion is
best-effort (can lag), expiry is ALSO enforced in code on every read.
"""
import secrets
from datetime import datetime, timedelta, timezone

from app.db import dynamodb as db
from app.models.common import now_iso

TTL_HOURS = 72


def create_token(
    interview_id: str,
    org_id: str,
    user_type: str,  # "candidate" | "panelist"
    user_id: str,
    name: str,
    email: str,
) -> str:
    token = secrets.token_urlsafe(24)
    expires = datetime.now(timezone.utc) + timedelta(hours=TTL_HOURS)
    db.put_item(
        {
            "PK": f"TOKEN#{token}",
            "SK": "META",
            "token": token,
            "interview_id": interview_id,
            "org_id": org_id,
            "user_type": user_type,
            "user_id": user_id,
            "name": name,
            "email": email,
            "used": False,
            "expires_at": expires.strftime("%Y-%m-%dT%H:%M:%SZ"),
            "ttl": int(expires.timestamp()),
            "created_at": now_iso(),
        }
    )
    return token


def get_token(token: str) -> dict | None:
    item = db.get_item(f"TOKEN#{token}", "META")
    if not item:
        return None
    # Enforce expiry in code (don't rely on best-effort TTL deletion).
    try:
        expires = datetime.strptime(item["expires_at"], "%Y-%m-%dT%H:%M:%SZ").replace(
            tzinfo=timezone.utc
        )
        if datetime.now(timezone.utc) > expires:
            item["expired"] = True
    except (KeyError, ValueError):
        pass
    return item


def mark_used(token: str) -> None:
    item = db.get_item(f"TOKEN#{token}", "META")
    if item:
        item["used"] = True
        item["used_at"] = now_iso()
        db.put_item(item)
