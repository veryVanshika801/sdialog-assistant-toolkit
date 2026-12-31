"""Application tests for SDialog Studio evaluation execution and storage."""
from __future__ import annotations

import sys
import tempfile
from pathlib import Path

PY_SERVICE = Path(__file__).resolve().parents[1] / "python_service"
if str(PY_SERVICE) not in sys.path:
    sys.path.insert(0, str(PY_SERVICE))

from services.evaluation_service import EvaluationService
from storage.conversation_store import ConversationStore
from storage.database import init_database
from storage.evaluation_store import EvaluationStore


def test_evaluation_stores_demo_scores():
    with tempfile.TemporaryDirectory() as tmp:
        db = str(Path(tmp) / "eval.db")
        init_database(db_path=db)
        convs = ConversationStore(db_path=db)
        evals = EvaluationStore(db_path=db)
        svc = EvaluationService(convs, evals)
        conv = convs.create(
            title="Eval Demo",
            turns=[
                {"speaker": "User", "text": "Please refund my order."},
                {"speaker": "Agent", "text": "Sorry about that, thank you for waiting."},
            ],
            events=[],
            source_mode="demo",
        )
        results = svc.evaluate(conv["id"], ["lexical_stats", "politeness_check"], [], mode="demo")
        assert len(results) == 2
        assert all(r["source_mode"] == "demo" for r in results)
