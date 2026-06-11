"""Create the InterviewScheduler single-table in DynamoDB (idempotent).

Usage:
    python -m scripts.provision_table

Reads AWS_PROFILE / AWS_REGION / DYNAMODB_TABLE_NAME / DYNAMODB_ENDPOINT_URL from
backend/.env. Safe to run multiple times.
"""
import sys

import boto3
from botocore.exceptions import ClientError

sys.path.insert(0, ".")
from app.config import get_settings  # noqa: E402

settings = get_settings()


def _client():
    session = (
        boto3.Session(profile_name=settings.aws_profile, region_name=settings.aws_region)
        if settings.aws_profile
        else boto3.Session(region_name=settings.aws_region)
    )
    kwargs = {}
    if settings.dynamodb_endpoint_url:
        kwargs["endpoint_url"] = settings.dynamodb_endpoint_url
    return session.client("dynamodb", **kwargs)


def main() -> None:
    client = _client()
    table = settings.dynamodb_table_name

    try:
        client.describe_table(TableName=table)
        print(f"Table '{table}' already exists. Nothing to do.")
        return
    except ClientError as exc:
        if exc.response["Error"]["Code"] != "ResourceNotFoundException":
            raise

    print(f"Creating table '{table}' in {settings.aws_region}...")
    client.create_table(
        TableName=table,
        BillingMode="PAY_PER_REQUEST",
        AttributeDefinitions=[
            {"AttributeName": "PK", "AttributeType": "S"},
            {"AttributeName": "SK", "AttributeType": "S"},
            {"AttributeName": "GSI1PK", "AttributeType": "S"},
            {"AttributeName": "GSI1SK", "AttributeType": "S"},
            {"AttributeName": "GSI2PK", "AttributeType": "S"},
            {"AttributeName": "GSI2SK", "AttributeType": "S"},
        ],
        KeySchema=[
            {"AttributeName": "PK", "KeyType": "HASH"},
            {"AttributeName": "SK", "KeyType": "RANGE"},
        ],
        GlobalSecondaryIndexes=[
            {
                "IndexName": "GSI1",
                "KeySchema": [
                    {"AttributeName": "GSI1PK", "KeyType": "HASH"},
                    {"AttributeName": "GSI1SK", "KeyType": "RANGE"},
                ],
                "Projection": {"ProjectionType": "ALL"},
            },
            {
                "IndexName": "GSI2",
                "KeySchema": [
                    {"AttributeName": "GSI2PK", "KeyType": "HASH"},
                    {"AttributeName": "GSI2SK", "KeyType": "RANGE"},
                ],
                "Projection": {"ProjectionType": "ALL"},
            },
        ],
    )

    client.get_waiter("table_exists").wait(TableName=table)
    print("Table is ACTIVE.")

    # Enable TTL on the 'ttl' attribute (for tokens). Not supported by DynamoDB Local.
    try:
        client.update_time_to_live(
            TableName=table,
            TimeToLiveSpecification={"Enabled": True, "AttributeName": "ttl"},
        )
        print("TTL enabled on 'ttl' attribute.")
    except ClientError as exc:
        print(f"(Skipped TTL setup: {exc.response['Error']['Code']})")


if __name__ == "__main__":
    main()
