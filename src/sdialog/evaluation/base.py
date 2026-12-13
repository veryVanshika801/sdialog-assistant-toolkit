"""Shared interfaces for dialogue evaluation.

Evaluation is kept separate from generation so the same metrics can be reused
across generated and reference dialogues.
"""
from typing import Any, Optional
from ..base import BaseModel


class BaseDialogScore(BaseModel):
    """Base interface for a score calculated from one dialogue."""

    name: str = "dialog_score"

    def __call__(self, dialog: Any) -> float:
        raise NotImplementedError("Subclasses must implement __call__.")


class BaseDialogFlowScore(BaseModel):
    """Base interface for a score calculated from a sequence of dialogues."""

    name: str = "dialog_flow_score"

    def __call__(self, dialogs: Any) -> float:
        raise NotImplementedError("Subclasses must implement __call__.")


class BaseLLMJudge(BaseDialogScore):
    """Base configuration shared by LLM-based dialogue judges."""

    model: Optional[str] = None
    reason: bool = False
