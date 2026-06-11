"""Seed demo data: an org + sample panelists for local/real-time testing.

Usage:
    python -m scripts.seed
"""
import sys

sys.path.insert(0, ".")

from app.config import get_settings  # noqa: E402
from app.db import dynamodb as db  # noqa: E402
from app.models.common import new_id, now_iso  # noqa: E402

settings = get_settings()
ORG = settings.default_org_id

PANELISTS = [
    {
        "name": "Asha Verma",
        "email": "asha@example.com",
        "title": "Principal Engineer",
        "skills": ["Python", "System Design", "DynamoDB", "AWS"],
    },
    {
        "name": "Rahul Nair",
        "email": "rahul@example.com",
        "title": "Senior Backend Engineer",
        "skills": ["Python", "FastAPI", "PostgreSQL", "Kubernetes"],
    },
    {
        "name": "Meera Iyer",
        "email": "meera@example.com",
        "title": "Engineering Manager",
        "skills": ["Behavioral", "Leadership", "System Design"],
    },
    {
        "name": "Sam Tudayekar",
        "email": "sam@example.com",
        "title": "Staff Engineer",
        "skills": ["Python", "React", "AWS", "System Design"],
    },
]


def main() -> None:
    db.put_item({"PK": f"ORG#{ORG}", "SK": "META", "org_id": ORG, "name": "Demo Org"})
    for p in PANELISTS:
        pid = new_id("p")
        ts = now_iso()
        db.put_item(
            {
                "PK": f"ORG#{ORG}",
                "SK": f"PANELIST#{pid}",
                "panelist_id": pid,
                "org_id": ORG,
                "name": p["name"],
                "email": p["email"],
                "title": p["title"],
                "skills": p["skills"],
                "interview_load": 0,
                "calendar_status": "not_connected",
                "created_at": ts,
                "updated_at": ts,
            }
        )
        for skill in p["skills"]:
            db.put_item(
                {
                    "PK": f"ORG#{ORG}",
                    "SK": f"PANELIST#{pid}#SKILL#{skill.lower()}",
                    "GSI2PK": f"ORG#{ORG}#SKILL#{skill.lower()}",
                    "GSI2SK": pid,
                    "panelist_id": pid,
                    "skill": skill,
                }
            )
        print(f"Seeded panelist {p['name']} ({pid})")
    print("Done.")


if __name__ == "__main__":
    main()
