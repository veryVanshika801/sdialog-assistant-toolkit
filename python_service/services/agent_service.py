"""Agent CRUD service backed by SQLite."""
from __future__ import annotations

import json
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from storage.database import get_connection


def _utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()


class AgentService:
    def __init__(self, db_path: str | None = None) -> None:
        self.db_path = db_path

    def _row_to_dict(self, row) -> Dict[str, Any]:
        return {
            "id": row["id"],
            "name": row["name"],
            "persona_id": row["persona_id"],
            "model_name": row["model_name"],
            "system_prompt": row["system_prompt"],
            "first_utterance": row["first_utterance"],
            "temperature": row["temperature"],
            "max_tokens": row["max_tokens"],
            "tools": json.loads(row["tools_json"] or "[]"),
            "orchestrators": json.loads(row["orchestrators_json"] or "[]"),
            "is_demo": bool(row["is_demo"]),
            "created_at": row["created_at"],
            "updated_at": row["updated_at"],
        }

    def list_all(self) -> List[Dict[str, Any]]:
        with get_connection(self.db_path) as conn:
            rows = conn.execute("SELECT * FROM agents ORDER BY created_at DESC").fetchall()
        return [self._row_to_dict(r) for r in rows]

    def get(self, agent_id: str) -> Optional[Dict[str, Any]]:
        with get_connection(self.db_path) as conn:
            row = conn.execute("SELECT * FROM agents WHERE id = ?", (agent_id,)).fetchone()
        return self._row_to_dict(row) if row else None

    def create(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        agent_id = payload.get("id") or f"agent_{uuid.uuid4().hex[:10]}"
        now = _utc_now()
        with get_connection(self.db_path) as conn:
            conn.execute(
                """
                INSERT INTO agents
                (id, name, persona_id, model_name, system_prompt, first_utterance, temperature, max_tokens, tools_json, orchestrators_json, is_demo, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    agent_id,
                    payload["name"],
                    payload.get("persona_id"),
                    payload.get("model_name", "openai:gpt-4.1"),
                    payload.get("system_prompt"),
                    payload.get("first_utterance"),
                    float(payload.get("temperature", 0.7)),
                    int(payload.get("max_tokens", 512)),
                    json.dumps(payload.get("tools", [])),
                    json.dumps(payload.get("orchestrators", [])),
                    1 if payload.get("is_demo") else 0,
                    now,
                    now,
                ),
            )
        return self.get(agent_id)  # type: ignore[return-value]

    def update(self, agent_id: str, updates: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        existing = self.get(agent_id)
        if not existing:
            return None
        merged = {**existing, **{k: v for k, v in updates.items() if v is not None}}
        now = _utc_now()
        with get_connection(self.db_path) as conn:
            conn.execute(
                """
                UPDATE agents
                SET name=?, persona_id=?, model_name=?, system_prompt=?, first_utterance=?,
                    temperature=?, max_tokens=?, tools_json=?, orchestrators_json=?, updated_at=?
                WHERE id=?
                """,
                (
                    merged["name"],
                    merged["persona_id"],
                    merged["model_name"],
                    merged["system_prompt"],
                    merged["first_utterance"],
                    float(merged["temperature"]),
                    int(merged["max_tokens"]),
                    json.dumps(merged.get("tools", [])),
                    json.dumps(merged.get("orchestrators", [])),
                    now,
                    agent_id,
                ),
            )
        return self.get(agent_id)

    def delete(self, agent_id: str) -> bool:
        with get_connection(self.db_path) as conn:
            cur = conn.execute("DELETE FROM agents WHERE id = ?", (agent_id,))
        return cur.rowcount > 0
