from __future__ import annotations

import asyncio
import cProfile
import logging
import random
import time
from collections.abc import Callable
from functools import wraps
from io import StringIO
from typing import Any

from google import genai
from google.genai import types

from ..config import Settings

logger = logging.getLogger(__name__)
SAFETY_SETTINGS = [
    types.SafetySetting(category=category, threshold="BLOCK_MEDIUM_AND_ABOVE")
    for category in ("HARM_CATEGORY_HARASSMENT", "HARM_CATEGORY_HATE_SPEECH", "HARM_CATEGORY_SEXUALLY_EXPLICIT", "HARM_CATEGORY_DANGEROUS_CONTENT")
]


def retry_transient[T](function: Callable[..., T]) -> Callable[..., T]:
    @wraps(function)
    def wrapped(*args: Any, **kwargs: Any) -> T:
        for attempt in range(4):
            try:
                return function(*args, **kwargs)
            except Exception as error:
                status = getattr(error, "status_code", None) or getattr(error, "status", None) or getattr(error, "code", None)
                if status not in (429, 503) or attempt == 3:
                    raise
                delay = min(1.5 * (2**attempt), 12) + random.uniform(0, 0.35)
                logger.warning("Gemini transient status %s; retry %s/3 in %.1fs", status, attempt + 1, delay)
                time.sleep(delay)
        raise RuntimeError("Retry loop exited unexpectedly")

    return wrapped


def profile_callable[T](function: Callable[..., T]) -> tuple[T, StringIO]:
    profiler = cProfile.Profile()
    result = profiler.runcall(function)
    report = StringIO()
    profiler.print_stats(sort="cumulative", file=report)
    return result, report


class GeminiGateway:
    """Infrastructure adapter for the synchronous official Google GenAI SDK."""

    def __init__(self, settings: Settings) -> None:
        if not settings.gemini_api_key:
            raise RuntimeError("GEMINI_API_KEY is not configured on the server")
        self.client = genai.Client(api_key=settings.gemini_api_key)
        self.model = settings.gemini_model
        self.profiling = settings.enable_profiling

    async def generate(self, prompt: str, *, schema: dict[str, Any] | None = None, search: bool = False) -> Any:
        config: dict[str, Any] = {"safety_settings": SAFETY_SETTINGS}
        if search:
            config["tools"] = [types.Tool(google_search=types.GoogleSearch())]
        elif schema:
            config.update(response_mime_type="application/json", response_schema=schema)

        @retry_transient
        def call_provider() -> Any:
            return self.client.models.generate_content(model=self.model, contents=prompt, config=config)

        if self.profiling:
            response, report = await asyncio.to_thread(profile_callable, call_provider)
            logger.info("Gemini provider profile:\n%s", report.getvalue())
            return response
        return await asyncio.to_thread(call_provider)

    @staticmethod
    def blocked(response: Any) -> dict[str, Any] | None:
        reason = getattr(getattr(response, "prompt_feedback", None), "block_reason", None)
        finish = getattr(response.candidates[0], "finish_reason", None) if response.candidates else None
        if reason and str(reason) not in {"BLOCK_REASON_UNSPECIFIED", "0"}:
            return {"blocked": True, "reason": "A solicitação foi retida pelos filtros de segurança.", "blockSource": "api_safety", "finishReason": str(reason)}
        if finish and str(finish) in {"SAFETY", "PROHIBITED_CONTENT", "BLOCKLIST", "SPII", "RECITATION"}:
            return {"blocked": True, "reason": "A resposta foi retida pelos filtros de segurança.", "blockSource": "api_safety", "finishReason": str(finish)}
        return None

