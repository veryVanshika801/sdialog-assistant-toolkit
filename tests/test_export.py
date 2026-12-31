"""Application tests for JSON and plain-text dialogue export."""
from __future__ import annotations

import json
import sys
import tempfile
from pathlib import Path

PY_SERVICE = Path(__file__).resolve().parents[1] / "python_service"
if str(PY_SERVICE) not in sys.path:
    sys.path.insert(0, str(PY_SERVICE))

from services.dialogue_service import DialogueService
from storage.conversation_store import ConversationStore
from storage.database import init_database


def test_export_json_and_text():
    with tempfile.TemporaryDirectory() as tmp:
        db = str(Path(tmp) / "export.db")
        init_database(db_path=db)
        store = ConversationStore(db_path=db)
        svc = DialogueService(store)
        conv = store.create(
            title="Export Demo",
            turns=[{"speaker": "Customer", "text": "Hi"}, {"speaker": "Support", "text": "Hello!"}],
            events=[],
            source_mode="demo",
        )
        json_out = svc.export_json(conv["id"])
        txt_out = svc.export_text(conv["id"])
        assert json_out is not None
        assert json.loads(json_out)["source_mode"] == "demo"
        assert txt_out is not None and "[Customer] Hi" in txt_out
