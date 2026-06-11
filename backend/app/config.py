from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # AWS
    aws_region: str = "ap-south-1"
    aws_profile: str | None = None
    dynamodb_table_name: str = "InterviewScheduler"
    # Empty -> real AWS. Set to http://localhost:8000 for DynamoDB Local.
    dynamodb_endpoint_url: str | None = None

    # OpenAI
    openai_api_key: str = ""
    openai_model: str = "gpt-4o-mini"

    # App
    frontend_url: str = "http://localhost:3000"
    default_org_id: str = "demo"

    # Email / Google (later phases)
    ses_from_email: str = ""
    google_client_id: str = ""
    google_client_secret: str = ""


@lru_cache
def get_settings() -> Settings:
    return Settings()
