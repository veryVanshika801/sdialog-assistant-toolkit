"""End-to-end integration test across Persona, Agent, Simulation, Evaluation, and Export."""
from __future__ import annotations

import sys
import tempfile
from pathlib import Path

PY_SERVICE = Path(__file__).resolve().parents[1] / "python_service"
if str(PY_SERVICE) not in sys.path:
    sys.path.insert(0, str(PY_SERVICE))

from services.agent_service import AgentService
from services.dialogue_service import DialogueService
from services.evaluation_service import EvaluationService
from services.persona_service import PersonaService
from services.simulation_service import SimulationService
from storage.conversation_store import ConversationStore
from storage.database import init_database
from storage.evaluation_store import EvaluationStore


def test_full_demo_workflow():
    with tempfile.TemporaryDirectory() as tmp:
        db = str(Path(tmp) / "integration.db")
        init_database(db_path=db)
        personas = PersonaService(db_path=db)
        agents = AgentService(db_path=db)
        convs = ConversationStore(db_path=db)
        evals = EvaluationStore(db_path=db)
        sim_svc = SimulationService(agents, personas, convs, db_path=db)
        eval_svc = EvaluationService(convs, evals)
        dlg_svc = DialogueService(convs)

        p1 = personas.create({"name": "Riley", "role": "Customer", "is_demo": True})
        p2 = personas.create({"name": "Ava", "role": "Support", "is_demo": True})
        a1 = agents.create({"name": "Customer", "persona_id": p1["id"], "model_name": "openai:gpt-4.1", "is_demo": True})
        a2 = agents.create({"name": "Support", "persona_id": p2["id"], "model_name": "openai:gpt-4.1", "is_demo": True})

        sim = sim_svc.run(
            {
                "title": "Integration Demo",
                "agent_a_id": a1["id"],
                "agent_b_id": a2["id"],
                "context_location": "Web chat",
                "context_environment": "Portal",
                "context_circumstances": "Invoice refund",
                "max_turns": 6,
                "seed": 42,
                "mode": "demo",
            }
        )
        scored = eval_svc.evaluate(sim["conversation_id"], ["lexical_stats", "turn_balance"], [], mode="demo")
        assert len(scored) == 2
        exported = dlg_svc.export_text(sim["conversation_id"])
        assert exported is not None and "source: demo" in exported
