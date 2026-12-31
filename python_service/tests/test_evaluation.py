"""Evaluation adapter and service tests for python_service."""
from __future__ import annotations

import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from services.evaluation_service import EvaluationService
from storage.conversation_store import ConversationStore
from storage.database import init_database
from storage.evaluation_store import EvaluationStore


def test_demo_evaluation_returns_labelled_metrics():
    with tempfile.TemporaryDirectory() as tmp:
        db = str(Path(tmp) / "eval.db")
        init_database(db_path=db)
        convs = ConversationStore(db_path=db)
        evals = EvaluationStore(db_path=db)
        svc = EvaluationService(convs, evals)

        conv = convs.create(
            title="Eval Test",
            turns=[
                {"speaker": "Customer", "text": "Please help, I need a refund."},
                {"speaker": "Support", "text": "I'm sorry! Thank you for verifying your account."},
            ],
            events=[
                {
                    "agent": "Support",
                    "action": "tool",
                    "actionLabel": "call",
                    "content": {"id": "c1", "name": "verify_account", "args": {"user_id": "123"}},
                    "timestamp": 1,
                }
            ],
            source_mode="demo",
        )
        results = svc.evaluate(
            conversation_id=conv["id"],
            metrics=["lexical_stats", "turn_balance", "politeness_check", "tool_sequence"],
            expected_tools=["verify_account"],
            mode="demo",
        )
        assert len(results) == 4
        assert all(item["source_mode"] == "demo" for item in results)
