"""Application tests for SDialog Studio conversation persistence."""
from __future__ import annotations

import sys
import tempfile
from pathlib import Path

PY_SERVICE = Path(__file__).resolve().parents[1] / "python_service"
if str(PY_SERVICE) not in sys.path:
    sys.path.insert(0, str(PY_SERVICE))

from storage.conversation_store import ConversationStore
from storage.database import init_database


def test_store_round_trip():
    with tempfile.TemporaryDirectory() as tmp:
        db = str(Path(tmp) / "conv.db")
        init_database(db_path=db)
        store = ConversationStore(db_path=db)
        conv = store.create(
            title="Round Trip Demo",
            turns=[{"speaker": "A", "text": "Hello"}, {"speaker": "B", "text": "Hi"}],
            events=[],
            source_mode="demo",
        )
        fetched = store.get(conv["id"])
        assert fetched is not None
        assert fetched["turn_count"] == 2
        assert store.delete(conv["id"]) is True
