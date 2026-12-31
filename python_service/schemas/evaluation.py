"""Pydantic schemas for conversation evaluation."""
from __future__ import annotations

from typing import Any, Dict, List, Literal, Optional

from pydantic import BaseModel, Field


class EvaluationRequest(BaseModel):
    conversation_id: str = Field(..., min_length=1)
    metrics: List[str] = Field(
        default_factory=lambda: ["lexical_stats", "turn_balance", "politeness_check", "tool_sequence"]
    )
    expected_tools: List[str] = Field(default_factory=lambda: ["verify_account", "refund"])
    judge_question: Optional[str] = "Did the support agent verify the customer's account before offering a refund?"
    mode: Literal["sdialog", "demo", "auto"] = "auto"


class EvaluationResultItem(BaseModel):
    id: str
    conversation_id: str
    metric_name: str
    metric_type: Literal["judge_yesno", "judge_score", "tool_sequence", "lexical", "readability", "custom"]
    score: Optional[float] = None
    passed: Optional[bool] = None
    reason: str
    source_mode: Literal["sdialog", "demo"]
    details: Dict[str, Any] = Field(default_factory=dict)
    created_at: str
