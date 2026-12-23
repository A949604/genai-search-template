from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .config import Settings
from .domain import is_prompt_injection
from .infrastructure.gemini_gateway import GeminiGateway
from .schemas import ResearchRequest, SearchRequest, SynthesizeRequest, ThoughtRequest
from .service import ResearchService

settings = Settings()
app = FastAPI(title="Flash Search API", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)


@app.exception_handler(HTTPException)
async def structured_http_error(_request: Request, error: HTTPException) -> JSONResponse:
    if isinstance(error.detail, dict):
        return JSONResponse(status_code=error.status_code, content=error.detail)
    return JSONResponse(status_code=error.status_code, content={"error": str(error.detail), "status": error.status_code, "code": "HTTP_ERROR", "stage": "API"})


def get_service() -> ResearchService:
    try:
        return ResearchService(GeminiGateway(settings))
    except RuntimeError as error:
        code = "MISSING_API_KEY"
        raise HTTPException(status_code=503, detail={"error": "Set GEMINI_API_KEY in the backend environment.", "status": 503, "code": code, "stage": "configuration"}) from error


@app.get("/api/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/api/research")
async def research(payload: ResearchRequest) -> dict:
    if is_prompt_injection(payload.query):
        block = {"isBlocked": True, "source": "local_heuristic", "reason": "A consulta contém padrões de prompt injection e foi bloqueada."}
        return {"blocked": block, "iterations": [], "stop_reason": "blocked", "final_answer": "", "final_cot": []}
    service = get_service()
    try:
        return await service.research(payload.query)
    except Exception as error:
        raise provider_error(error, "Research") from error


@app.post("/api/agent/thought")
async def thought(payload: ThoughtRequest) -> dict:
    if is_prompt_injection(payload.query):
        return {"blocked": True, "reason": "A consulta contém padrões de prompt injection e foi bloqueada.", "blockSource": "local_heuristic", "finishReason": "PROMPT_INJECTION"}
    service = get_service()
    try:
        return await service.thought(payload.query, payload.observations, payload.round, payload.executedQueries)
    except Exception as error:
        raise provider_error(error, "Thought") from error


@app.post("/api/agent/search")
async def search(payload: SearchRequest, service: ResearchService = Depends(get_service)) -> dict:  # noqa: B008
    try:
        return await service.search(payload.search_query)
    except Exception as error:
        raise provider_error(error, "Action / Search") from error


@app.post("/api/agent/synthesize")
async def synthesize(payload: SynthesizeRequest, service: ResearchService = Depends(get_service)) -> dict:  # noqa: B008
    try:
        return await service.synthesize(payload.query, payload.iterations, payload.stop_reason)
    except Exception as error:
        raise provider_error(error, "Final Synthesis") from error


def provider_error(error: Exception, stage: str) -> HTTPException:
    response = getattr(error, "response", None)
    status = getattr(error, "status_code", None) or getattr(error, "status", None) or getattr(response, "status_code", None) or getattr(error, "code", None) or 502
    if status not in (400, 401, 403, 404, 429, 500, 503):
        status = 502
    code = {429: "RESOURCE_EXHAUSTED", 503: "SERVICE_UNAVAILABLE"}.get(status, "PROVIDER_ERROR")
    return HTTPException(status_code=status, detail={"error": "Falha ao consultar o provedor de IA.", "status": status, "code": code, "stage": stage})

