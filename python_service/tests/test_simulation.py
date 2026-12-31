"""Tests for deterministic mock simulation and real sdialog adapter error behavior."""
from __future__ import annotations

import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from adapters.mock_adapter import MockAdapter
from services.agent_service import AgentService
from services.persona_service import PersonaService
from services.simulation_service import SimulationService
from storage.conversation_store import ConversationStore
from storage.database import init_database


def test_demo_simulation_persists_labelled_conversation():
    with tempfile.TemporaryDirectory() as tmp:
        db = str(Path(tmp) / "test.db")
        init_database(db_path=db)
        personas = PersonaService(db_path=db)
        agents = AgentService(db_path=db)
        convs = ConversationStore(db_path=db)
        svc = SimulationService(agents, personas, convs, mock_adapter=MockAdapter(), db_path=db)

        pa = personas.create({"name": "Riley", "role": "Customer", "is_demo": True})
        pb = personas.create({"name": "Ava", "role": "Support Agent", "is_demo": True})
        a = agents.create({"name": "Customer", "persona_id": pa["id"], "model_name": "openai:gpt-4.1", "is_demo": True})
        b = agents.create({"name": "Support", "persona_id": pb["id"], "model_name": "openai:gpt-4.1", "is_demo": True})

        sim = svc.run(
            {
                "title": "Billing Demo",
                "agent_a_id": a["id"],
                "agent_b_id": b["id"],
                "context_location": "Web chat",
                "context_environment": "Support portal",
                "context_circumstances": "Double charge inquiry",
                "max_turns": 4,
                "seed": 13,
                "mode": "demo",
            }
        )
        assert sim["mode"] == "demo"
        assert sim["disclaimer"] is not None
        assert len(sim["turns"]) == 4
        stored = convs.get(sim["conversation_id"])
        assert stored is not None
        assert stored["source_mode"] == "demo"
