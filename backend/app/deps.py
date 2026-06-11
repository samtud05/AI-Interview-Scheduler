"""Shared dependencies.

Auth is not wired yet (Cognito comes in a later phase). For now org_id is taken
from the X-Org-Id header, falling back to the configured default org. Once Cognito
is in place, org_id will be derived from the validated JWT instead — never trusted
from a client header.
"""
from fastapi import Header

from app.config import get_settings


def get_org_id(x_org_id: str | None = Header(default=None)) -> str:
    return x_org_id or get_settings().default_org_id
