"""Application tests for SDialog Studio agent management."""
from __future__ import annotations

import sys
import tempfile
from pathlib import Path

PY_SERVICE = Path(__file__).resolve().parents[1] / "python_service"
if str(PY_SERVICE) not in sys.path:
    sys.path.insert(0, str(PY_SERVICE))

from services.agent_service import AgentService
from storage.database import init_database


def test_agent_crud_lifecycle():
    with tempfile.TemporaryDirectory() as tmp:
        db = str(Path(tmp) / "agents.db")
        init_database(db_path=db)
        svc = AgentService(db_path=db)

        created = svc.create(
            {
                "name": "BillingSupport",
                "model_name": "openai:gpt-4.1",
                "temperature": 0.3,
                "max_tokens": 512,
                "tools": ["verify_account", "refund"],
                "is_demo": True,
            }
        )
        assert created["name"] == "BillingSupport"
        updated = svc.update(created["id"], {"temperature": 0.6})
        assert updated is not None and updated["temperature"] == 0.6
        assert len(svc.list_all()) == 1
        assert svc.delete(created["id"]) is True
        assert svc.get(created["id"]) is None
