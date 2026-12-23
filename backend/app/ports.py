from typing import Any, Protocol


class ResearchProvider(Protocol):
    async def generate(self, prompt: str, *, schema: dict[str, Any] | None = None, search: bool = False) -> Any: ...
    @staticmethod
    def blocked(response: Any) -> dict[str, Any] | None: ...

