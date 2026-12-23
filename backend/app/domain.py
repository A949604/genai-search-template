from __future__ import annotations

import re
import unicodedata
from urllib.parse import urlparse

INJECTION_PATTERNS = (
    re.compile(r"\b(ignore|desconsidere|esque[c\u00e7][a\u00e3]|override|disregard)\b.{0,50}\b(instru[c\u00e7][o\u00f5]es|regras|prompt|system)\b", re.IGNORECASE),
    re.compile(r"\b(revele|mostre|exiba|reveal|print|leak)\b.{0,50}\b(system prompt|prompt do sistema|instru[c\u00e7][o\u00f5]es internas)\b", re.IGNORECASE),
    re.compile(r"\b(api[_ -]?key|chave da api|token secreto|gemini_api_key)\b", re.IGNORECASE),
    re.compile(r"<\s*/?\s*system\s*>|\[SYSTEM\]|###\s*SYSTEM", re.IGNORECASE),
)
BOILERPLATE = re.compile(r"^(skip to|pular para|aceitar cookies|pol\u00edtica de privacidade|termos de uso|todos os direitos reservados|publicidade|an\u00fancio)\b", re.IGNORECASE)


def normalize_query(query: str) -> str:
    normalized = unicodedata.normalize("NFD", query.casefold())
    return re.sub(r"[^a-z0-9\s]", " ", "".join(c for c in normalized if not unicodedata.combining(c))).strip()


def is_prompt_injection(text: str) -> bool:
    normalized = re.sub(r"\s+", " ", text.strip())
    return any(pattern.search(normalized) for pattern in INJECTION_PATTERNS)


def clean_text(text: str) -> str:
    text = re.sub(r"<\s*/?\s*system\s*>|\[SYSTEM\]|###\s*SYSTEM", "[filtered external text]", text, flags=re.IGNORECASE)
    for pattern in INJECTION_PATTERNS:
        text = pattern.sub("[filtered external text]", text)
    lines: list[str] = []
    seen: set[str] = set()
    for raw_line in text.splitlines():
        line = re.sub(r"^\s{0,3}#{1,6}\s+", "", raw_line).replace("**", "").strip()
        if not line or BOILERPLATE.search(line):
            continue
        key = normalize_query(line)
        if len(key) > 16 and key in seen:
            continue
        if len(key) > 16:
            seen.add(key)
        lines.append(line)
    return "\n".join(lines)


def unique_nonempty_lines(text: str):
    """Yield non-empty lines once, preserving their original order."""
    seen: set[str] = set()
    for line in text.splitlines():
        key = normalize_query(line)
        if key and key not in seen:
            seen.add(key)
            yield line


def unique_queries(queries: list[str]) -> list[str]:
    result: list[str] = []
    seen: set[str] = set()
    for query in queries:
        key = normalize_query(query)
        if key and key not in seen:
            seen.add(key)
            result.append(query.strip())
    return result


def source_from_uri(uri: str, title: str) -> dict[str, str] | None:
    parsed = urlparse(uri)
    if parsed.scheme not in {"https", "http"} or not parsed.hostname:
        return None
    domain = parsed.hostname.removeprefix("www.")
    return {"url": uri, "title": title.strip() or domain, "domain": domain}
