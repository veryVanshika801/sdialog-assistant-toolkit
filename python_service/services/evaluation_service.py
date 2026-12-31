"""Conversation evaluation service wrapping sdialog_adapter and mock_adapter."""
from __future__ import annotations

from typing import Any, Dict, List, Optional

from adapters.mock_adapter import MockAdapter
from adapters.sdialog_adapter import SDialogAdapter, SDialogUnavailableError
from config import settings
from storage.conversation_store import ConversationStore
from storage.evaluation_store import EvaluationStore


class EvaluationService:
    def __init__(
        self,
        conversation_store: ConversationStore,
        evaluation_store: EvaluationStore,
        sdialog_adapter: SDialogAdapter | None = None,
        mock_adapter: MockAdapter | None = None,
    ) -> None:
        self.conversation_store = conversation_store
        self.evaluation_store = evaluation_store
        self.sdialog_adapter = sdialog_adapter or SDialogAdapter()
        self.mock_adapter = mock_adapter or MockAdapter()

    def list_results(self, conversation_id: Optional[str] = None) -> List[Dict[str, Any]]:
        return self.evaluation_store.list_all(conversation_id=conversation_id)

    def evaluate(
        self,
        conversation_id: str,
        metrics: List[str],
        expected_tools: List[str],
        judge_question: Optional[str] = None,
        mode: str = "auto",
    ) -> List[Dict[str, Any]]:
        conv = self.conversation_store.get(conversation_id)
        if not conv:
            raise ValueError(f"Conversation '{conversation_id}' not found.")

        if mode == "sdialog":
            raw_items = self.sdialog_adapter.evaluate_conversation(
                conv, metrics, expected_tools, judge_question
            )
        elif mode == "demo":
            raw_items = self.mock_adapter.evaluate_conversation(
                conv, metrics, expected_tools, judge_question
            )
        elif not settings.demo_mode and self.sdialog_adapter.available:
            raw_items = self.sdialog_adapter.evaluate_conversation(
                conv, metrics, expected_tools, judge_question
            )
        elif settings.demo_mode:
            raw_items = self.mock_adapter.evaluate_conversation(
                conv, metrics, expected_tools, judge_question
            )
        else:
            raise SDialogUnavailableError(
                "Real SDialog evaluators are unavailable and DEMO_MODE is disabled."
            )

        return self.evaluation_store.save_many(conversation_id, raw_items)
