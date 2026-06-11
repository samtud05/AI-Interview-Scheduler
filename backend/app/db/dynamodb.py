"""DynamoDB single-table access helpers.

Table: InterviewScheduler (single-table design)
  PK / SK            primary keys
  GSI1PK / GSI1SK    interviews by org + status, sorted by created_at
  GSI2PK / GSI2SK    panelists by org + skill
  ttl                optional TTL attribute (epoch seconds) for tokens
"""
from decimal import Decimal
from functools import lru_cache
from typing import Any

import boto3
from boto3.dynamodb.conditions import Key

from app.config import get_settings

GSI1 = "GSI1"
GSI2 = "GSI2"


@lru_cache
def _session() -> boto3.Session:
    settings = get_settings()
    if settings.aws_profile:
        return boto3.Session(
            profile_name=settings.aws_profile, region_name=settings.aws_region
        )
    return boto3.Session(region_name=settings.aws_region)


@lru_cache
def get_table():
    settings = get_settings()
    kwargs: dict[str, Any] = {}
    if settings.dynamodb_endpoint_url:
        kwargs["endpoint_url"] = settings.dynamodb_endpoint_url
    resource = _session().resource("dynamodb", **kwargs)
    return resource.Table(settings.dynamodb_table_name)


def _clean(value: Any) -> Any:
    """Recursively convert floats to Decimal (DynamoDB requirement) and drop None."""
    if isinstance(value, float):
        return Decimal(str(value))
    if isinstance(value, dict):
        return {k: _clean(v) for k, v in value.items() if v is not None}
    if isinstance(value, list):
        return [_clean(v) for v in value]
    return value


def _undecimal(value: Any) -> Any:
    """Convert Decimal back to int/float for JSON serialization."""
    if isinstance(value, Decimal):
        return int(value) if value % 1 == 0 else float(value)
    if isinstance(value, dict):
        return {k: _undecimal(v) for k, v in value.items()}
    if isinstance(value, list):
        return [_undecimal(v) for v in value]
    return value


def put_item(item: dict[str, Any]) -> dict[str, Any]:
    get_table().put_item(Item=_clean(item))
    return item


def get_item(pk: str, sk: str) -> dict[str, Any] | None:
    resp = get_table().get_item(Key={"PK": pk, "SK": sk})
    item = resp.get("Item")
    return _undecimal(item) if item else None


def query_pk(pk: str, sk_prefix: str | None = None) -> list[dict[str, Any]]:
    cond = Key("PK").eq(pk)
    if sk_prefix:
        cond = cond & Key("SK").begins_with(sk_prefix)
    resp = get_table().query(KeyConditionExpression=cond)
    return [_undecimal(i) for i in resp.get("Items", [])]


def query_gsi(
    index_name: str, pk_name: str, pk_value: str, scan_forward: bool = False
) -> list[dict[str, Any]]:
    resp = get_table().query(
        IndexName=index_name,
        KeyConditionExpression=Key(pk_name).eq(pk_value),
        ScanIndexForward=scan_forward,
    )
    return [_undecimal(i) for i in resp.get("Items", [])]


def delete_item(pk: str, sk: str) -> None:
    get_table().delete_item(Key={"PK": pk, "SK": sk})
