"""SQLite persistence for conversations and simulations."""
from __future__ import annotations

import json
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from storage.database import get_connection


def _utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()


class ConversationStore:
    def __init__(self, db_path: str | None = None) -> None:
        self.db_path = db_path

    def create(
        self,
        title: str,
        turns: List[Dict[str, Any]],
        events: List[Dict[str, Any]],
        personas: Dict[str, Any] | None = None,
        context: Dict[str, Any] | None = None,
        source_mode: str = "demo",
        simulation_id: Optional[str] = None,
        notes: Optional[str] = None,
    ) -> Dict[str, Any]:
        conv_id = f"conv_{uuid.uuid4().hex[:10]}"
        now = _utc_now()
        with get_connection(self.db_path) as conn:
            conn.execute(
                """
                INSERT INTO conversations
                (id, simulation_id, title, source_mode, personas_json, context_json, turns_json, events_json, notes, turn_count, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    conv_id,
                    simulation_id,
                    title,
                    source_mode,
                    json.dumps(personas or {}),
                    json.dumps(context or {}),
                    json.dumps(turns),
                    json.dumps(events),
                    notes,
                    len(turns),
                    now,
                    now,
                ),
            )
        return self.get(conv_id)  # type: ignore[return-value]

    def _row_to_dict(self, row) -> Dict[str, Any]:
        return {
            "id": row["id"],
            "simulation_id": row["simulation_id"],
            "title": row["title"],
            "source_mode": row["source_mode"],
            "personas": json.loads(row["personas_json"] or "{}"),
            "context": json.loads(row["context_json"] or "{}"),
            "turns": json.loads(row["turns_json"] or "[]"),
            "events": json.loads(row["events_json"] or "[]"),
            "notes": row["notes"],
            "turn_count": row["turn_count"],
            "created_at": row["created_at"],
            "updated_at": row["updated_at"],
        }

    def list_all(self) -> List[Dict[str, Any]]:
        with get_connection(self.db_path) as conn:
            rows = conn.execute("SELECT * FROM conversations ORDER BY created_at DESC").fetchall()
        return [self._row_to_dict(r) for r in rows]

    def get(self, conv_id: str) -> Optional[Dict[str, Any]]:
        with get_connection(self.db_path) as conn:
            row = conn.execute("SELECT * FROM conversations WHERE id = ?", (conv_id,)).fetchone()
        return self._row_to_dict(row) if row else None

    def delete(self, conv_id: str) -> bool:
        with get_connection(self.db_path) as conn:
            cur = conn.execute("DELETE FROM conversations WHERE id = ?", (conv_id,))
        return cur.rowcount > 0
