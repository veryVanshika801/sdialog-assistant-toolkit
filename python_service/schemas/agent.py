"""Pydantic schemas for agents."""
from __future__ import annotations

from typing import List, Optional

from pydantic import BaseModel, Field


class AgentBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    persona_id: Optional[str] = None
    model_name: str = Field("openai:gpt-4.1", min_length=1, max_length=200)
    system_prompt: Optional[str] = None
    first_utterance: Optional[str] = None
    temperature: float = Field(0.7, ge=0.0, le=2.0)
    max_tokens: int = Field(512, ge=16, le=32768)
    tools: List[str] = Field(default_factory=list)
    orchestrators: List[str] = Field(default_factory=list)
    is_demo: bool = False


class AgentCreate(AgentBase):
    pass


class AgentUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=120)
    persona_id: Optional[str] = None
    model_name: Optional[str] = None
    system_prompt: Optional[str] = None
    first_utterance: Optional[str] = None
    temperature: Optional[float] = Field(None, ge=0.0, le=2.0)
    max_tokens: Optional[int] = Field(None, ge=16, le=32768)
    tools: Optional[List[str]] = None
    orchestrators: Optional[List[str]] = None


class AgentResponse(AgentBase):
    id: str
    created_at: str
    updated_at: str
