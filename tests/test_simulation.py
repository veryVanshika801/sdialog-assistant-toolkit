"""Application tests for SDialog Studio simulation orchestration."""
from __future__ import annotations

import sys
import tempfile
from pathlib import Path

PY_SERVICE = Path(__file__).resolve().parents[1] / "python_service"
if str(PY_SERVICE) not in sys.path:
    sys.path.insert(0, str(PY_SERVICE))

from services.agent_service import AgentService
from services.persona_service import PersonaService
from services.simulation_service import SimulationService
from storage.conversation_store import ConversationStore
from storage.database import init_database


def test_simulation_demo_labels_output():
    with tempfile.TemporaryDirectory() as tmp:
        db = str(Path(tmp) / "sim.db")
        init_database(db_path=db)
        personas = PersonaService(db_path=db)
        agents = AgentService(db_path=db)
        convs = ConversationStore(db_path=db)
        sim_svc = SimulationService(agents, personas, convs, db_path=db)

        a = agents.create({"name": "Customer", "model_name": "openai:gpt-4.1", "is_demo": True})
        b = agents.create({"name": "Support", "model_name": "openai:gpt-4.1", "is_demo": True})
        result = sim_svc.run(
            {
                "title": "Demo Billing Run",
                "agent_a_id": a["id"],
                "agent_b_id": b["id"],
                "context_location": "Web chat",
                "context_environment": "Support portal",
                "context_circumstances": "Double charge dispute",
                "max_turns": 4,
                "seed": 13,
                "mode": "demo",
            }
        )
        assert result["mode"] == "demo"
        assert "DEMONSTRATION DATA" in (result["disclaimer"] or "")
        assert len(result["turns"]) == 4
