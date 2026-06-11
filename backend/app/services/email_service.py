"""Email sending via AWS SES, with a console fallback for local dev.

SES starts in sandbox mode (can only send to verified addresses). Until SES is
configured (SES_FROM_EMAIL set + addresses verified), emails are logged to the
console and the relevant link is returned so flows can be tested end-to-end.
"""
import logging

import boto3
from botocore.exceptions import ClientError

from app.config import get_settings

logger = logging.getLogger("email")
settings = get_settings()


def _ses_client():
    session = (
        boto3.Session(profile_name=settings.aws_profile, region_name=settings.aws_region)
        if settings.aws_profile
        else boto3.Session(region_name=settings.aws_region)
    )
    return session.client("ses")


def send_email(to_email: str, subject: str, body_text: str, body_html: str | None = None) -> dict:
    if not settings.ses_from_email:
        logger.warning("[EMAIL:console] To=%s | %s\n%s", to_email, subject, body_text)
        return {"sent": False, "channel": "console", "to": to_email, "subject": subject}

    try:
        client = _ses_client()
        client.send_email(
            Source=settings.ses_from_email,
            Destination={"ToAddresses": [to_email]},
            Message={
                "Subject": {"Data": subject},
                "Body": {
                    "Text": {"Data": body_text},
                    **({"Html": {"Data": body_html}} if body_html else {}),
                },
            },
        )
        return {"sent": True, "channel": "ses", "to": to_email}
    except ClientError as exc:
        logger.error("SES send failed to %s: %s", to_email, exc)
        return {"sent": False, "channel": "ses", "error": str(exc), "to": to_email}


def send_slot_request(to_email: str, name: str, interview_title: str, link: str) -> dict:
    subject = f"Action needed: pick your interview slots — {interview_title}"
    body = (
        f"Hi {name},\n\n"
        f"You're invited to interview for: {interview_title}.\n"
        f"Please pick exactly 3 available time slots using this link:\n\n{link}\n\n"
        f"This link expires in 72 hours.\n\nThanks."
    )
    result = send_email(to_email, subject, body)
    result["link"] = link
    return result


def _format_slot(slot_utc: str) -> str:
    """Human-friendly UTC display (recipient sees UTC; local handled in UI/ICS)."""
    from datetime import datetime

    try:
        dt = datetime.strptime(slot_utc, "%Y-%m-%dT%H:%M:%SZ")
        return dt.strftime("%A, %d %b %Y at %H:%M UTC")
    except ValueError:
        return slot_utc


def send_confirmation(
    to_email: str, name: str, interview_title: str, slot_utc: str, meet_link: str | None = None
) -> dict:
    subject = f"Interview confirmed — {interview_title}"
    when = _format_slot(slot_utc)
    meet_line = f"\nGoogle Meet: {meet_link}\n" if meet_link else ""
    body = (
        f"Hi {name},\n\n"
        f"Your interview for '{interview_title}' is confirmed.\n\n"
        f"When: {when}\n"
        f"(Please convert to your local timezone.)\n"
        f"{meet_line}\n"
        f"A calendar invite will follow.\n\nThanks."
    )
    return send_email(to_email, subject, body)
