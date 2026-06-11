"""Swappable LLM provider.

Default implementation uses OpenAI. The interface returns parsed JSON objects so
callers never touch raw model text. Swap this for a Bedrock implementation later
without changing any caller.
"""
import json
from abc import ABC, abstractmethod
from functools import lru_cache

from openai import OpenAI

from app.config import get_settings


class LLMProvider(ABC):
    @abstractmethod
    def complete_json(self, system: str, user: str, max_tokens: int = 1024) -> dict | list:
        """Run a prompt and return parsed JSON (object or array)."""


class OpenAIProvider(LLMProvider):
    def __init__(self) -> None:
        settings = get_settings()
        if not settings.openai_api_key:
            raise RuntimeError("OPENAI_API_KEY is not set in backend/.env")
        self._client = OpenAI(api_key=settings.openai_api_key)
        self._model = settings.openai_model

    def complete_json(self, system: str, user: str, max_tokens: int = 1024) -> dict | list:
        resp = self._client.chat.completions.create(
            model=self._model,
            max_tokens=max_tokens,
            temperature=0.2,
            response_format={"type": "json_object"},
            messages=[
                {"role": "system", "content": system},
                {"role": "user", "content": user},
            ],
        )
        text = resp.choices[0].message.content or "{}"
        return json.loads(text)


@lru_cache
def get_llm() -> LLMProvider:
    return OpenAIProvider()
