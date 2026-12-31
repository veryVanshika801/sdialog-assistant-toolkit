"""SQLite storage layer tests for python_service."""
from __future__ import annotations

import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from storage.conversation_store import ConversationStore
from storage.database import init_database
from storage.evaluation_store import EvaluationStore


def test_conversation_and_evaluation_persistence():
    with tempfile.TemporaryDirectory() as tmp:
        db = str(Path(tmp) / "store.db")
        init_database(db_path=db)
        convs = ConversationStore(db_path=db)
        evals = EvaluationStore(db_path=db)

        created = convs.create(
            title="Storage Check",
            turns=[{"speaker": "User", "text": "Hello"}, {"speaker": "Agent", "text": "Hi there!"}],
            events=[],
            source_mode="demo",
        )
        assert convs.get(created["id"]) is not None
        saved_evals = evals.save_many(
            created["id"],
            [
                {
                    "metric_name": "Turn Count",
                    "metric_type": "lexical",
                    "score": 2.0,
                    "passed": True,
                    "reason": "Two turns persisted.",
                    "source_mode": "demo",
                }
            ],
        )
        assert len(saved_evals) == 1
        assert len(evals.list_all(created["id"])) == 1
        assert convs.delete(created["id"]) is True
        assert convs.get(created["id"]) is None
