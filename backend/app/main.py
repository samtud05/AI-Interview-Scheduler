from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.routers import calendar, interviews, panelists, slots, webhooks

settings = get_settings()

app = FastAPI(title="AI Interview Scheduler", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_url, "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(interviews.router, prefix="/api/v1/interviews", tags=["interviews"])
app.include_router(panelists.router, prefix="/api/v1/panelists", tags=["panelists"])
app.include_router(slots.router, prefix="/api/v1/slots", tags=["slots"])
app.include_router(calendar.router, prefix="/api/v1/calendar", tags=["calendar"])
app.include_router(webhooks.router, prefix="/webhooks", tags=["webhooks"])


@app.get("/health")
def health() -> dict:
    return {"status": "ok", "table": settings.dynamodb_table_name, "region": settings.aws_region}


# AWS Lambda entrypoint (used in deployment; harmless locally).
try:
    from mangum import Mangum

    handler = Mangum(app)
except ImportError:  # pragma: no cover
    handler = None
