import uuid
from datetime import datetime, timezone


def now_iso() -> str:
    """Current UTC time as ISO 8601 string (Z suffix). All datetimes stored in UTC."""
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def new_id(prefix: str) -> str:
    """Generate a sortable-ish unique id, e.g. iv_01HXY...."""
    return f"{prefix}_{uuid.uuid4().hex[:24]}"
