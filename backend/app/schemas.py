from pydantic import BaseModel, Field


class Observation(BaseModel):
    round: int
    search_query: str = ""
    observation_text: str = ""
    cot_steps: list[str] = Field(default_factory=list)


class ThoughtRequest(BaseModel):
    query: str = Field(min_length=1, max_length=8000)
    observations: list[Observation] = Field(default_factory=list)
    round: int = Field(default=1, ge=1, le=3)
    executedQueries: list[str] = Field(default_factory=list)


class ResearchRequest(BaseModel):
    query: str = Field(min_length=1, max_length=8000)


class SearchRequest(BaseModel):
    search_query: str = Field(min_length=1, max_length=1000)
    original_query: str = Field(default="", max_length=8000)


class SynthesizeRequest(BaseModel):
    query: str = Field(min_length=1, max_length=8000)
    iterations: list[Observation] = Field(default_factory=list)
    stop_reason: str = "sufficient_evidence"

