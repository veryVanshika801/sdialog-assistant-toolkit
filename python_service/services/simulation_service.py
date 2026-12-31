"""Simulation execution service dispatching to sdialog_adapter or mock_adapter."""
from __future__ import annotations

import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List

from adapters.mock_adapter import MockAdapter
from adapters.sdialog_adapter import SDialogAdapter, SDialogUnavailableError
from config import settings
from services.agent_service import AgentService
from services.persona_service import PersonaService
from storage.conversation_store import ConversationStore
from storage.database import get_connection


def _utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()


class SimulationService:
    def __init__(
        self,
        agent_service: AgentService,
        persona_service: PersonaService,
        conversation_store: ConversationStore,
        sdialog_adapter: SDialogAdapter | None = None,
        mock_adapter: MockAdapter | None = None,
        db_path: str | None = None,
    ) -> None:
        self.agent_service = agent_service
        self.persona_service = persona_service
        self.conversation_store = conversation_store
        self.sdialog_adapter = sdialog_adapter or SDialogAdapter()
        self.mock_adapter = mock_adapter or MockAdapter()
        self.db_path = db_path

    def list_simulations(self) -> List[Dict[str, Any]]:
        with get_connection(self.db_path) as conn:
            rows = conn.execute("SELECT * FROM simulations ORDER BY created_at DESC").fetchall()
        return [dict(r) for r in rows]

    def run(self, request: Dict[str, Any]) -> Dict[str, Any]:
        agent_a = self.agent_service.get(request["agent_a_id"])
        agent_b = self.agent_service.get(request["agent_b_id"])
        if not agent_a or not agent_b:
            raise ValueError("Both agent_a_id and agent_b_id must reference existing agents.")

        persona_a = self.persona_service.get(agent_a["persona_id"]) if agent_a.get("persona_id") else None
        persona_b = self.persona_service.get(agent_b["persona_id"]) if agent_b.get("persona_id") else None

        requested_mode = request.get("mode", "auto")
        if requested_mode == "sdialog":
            result = self.sdialog_adapter.run_simulation(
                agent_a,
                agent_b,
                persona_a,
                persona_b,
                request["context_location"],
                request["context_environment"],
                request["context_circumstances"],
                request["max_turns"],
                request.get("seed"),
            )
        elif requested_mode == "demo":
            result = self.mock_adapter.run_simulation(
                agent_a,
                agent_b,
                persona_a,
                persona_b,
                request["context_location"],
                request["context_environment"],
                request["context_circumstances"],
                request["max_turns"],
                request.get("seed"),
            )
        else:
            if not settings.demo_mode and self.sdialog_adapter.available:
                result = self.sdialog_adapter.run_simulation(
                    agent_a,
                    agent_b,
                    persona_a,
                    persona_b,
                    request["context_location"],
                    request["context_environment"],
                    request["context_circumstances"],
                    request["max_turns"],
                    request.get("seed"),
                )
            elif settings.demo_mode:
                result = self.mock_adapter.run_simulation(
                    agent_a,
                    agent_b,
                    persona_a,
                    persona_b,
                    request["context_location"],
                    request["context_environment"],
                    request["context_circumstances"],
                    request["max_turns"],
                    request.get("seed"),
                )
            else:
                raise SDialogUnavailableError(
                    "Live SDialog backend unavailable and DEMO_MODE is disabled."
                )

        sim_id = f"sim_{uuid.uuid4().hex[:10]}"
        created_at = _utc_now()
        completed_at = _utc_now()
        with get_connection(self.db_path) as conn:
            conn.execute(
                """
                INSERT INTO simulations
                (id, title, agent_a_id, agent_b_id, context_location, context_environment, context_circumstances, max_turns, seed, mode, status, created_at, completed_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'completed', ?, ?)
                """,
                (
                    sim_id,
                    request["title"],
                    agent_a["id"],
                    agent_b["id"],
                    request["context_location"],
                    request["context_environment"],
                    request["context_circumstances"],
                    request["max_turns"],
                    request.get("seed"),
                    result["mode"],
                    created_at,
                    completed_at,
                ),
            )

        conv = self.conversation_store.create(
            title=request["title"],
            turns=result["turns"],
            events=result["events"],
            personas=result["personas"],
            context=result["context"],
            source_mode=result["mode"],
            simulation_id=sim_id,
            notes=result.get("disclaimer"),
        )
        return {
            "id": sim_id,
            "conversation_id": conv["id"],
            "title": request["title"],
            "mode": result["mode"],
            "status": "completed",
            "turns": result["turns"],
            "events": result["events"],
            "personas": result["personas"],
            "context": result["context"],
            "disclaimer": result.get("disclaimer"),
            "created_at": created_at,
            "completed_at": completed_at,
        }
