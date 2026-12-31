"""Pydantic schemas for multi-agent simulations and dialogues."""
from __future__ import annotations

from typing import Any, Dict, List, Literal, Optional

from pydantic import BaseModel, Field


class SimulationRequest(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)
    agent_a_id: str = Field(..., min_length=1)
    agent_b_id: str = Field(..., min_length=1)
    context_location: str = "Web chat"
    context_environment: str = "Customer support portal"
    context_circumstances: str = "General assistance inquiry"
    max_turns: int = Field(6, ge=2, le=30)
    seed: Optional[int] = 13
    mode: Literal["sdialog", "demo", "auto"] = "auto"


class Turn(BaseModel):
    speaker: str
    text: str


class DialogEvent(BaseModel):
    agent: str
    action: str
    actionLabel: Optional[str] = None
    content: Any
    timestamp: int


class SimulationResponse(BaseModel):
    id: str
    conversation_id: str
    title: str
    mode: Literal["sdialog", "demo"]
    status: Literal["completed", "failed"]
    turns: List[Turn]
    events: List[DialogEvent]
    personas: Dict[str, Any] = Field(default_factory=dict)
    context: Dict[str, Any] = Field(default_factory=dict)
    disclaimer: Optional[str] = None
    created_at: str
    completed_at: Optional[str] = None
