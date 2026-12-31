"""Persona CRUD service backed by SQLite."""
from __future__ import annotations

import json
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from storage.database import get_connection


def _utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()


class PersonaService:
    def __init__(self, db_path: str | None = None) -> None:
        self.db_path = db_path

    def _row_to_dict(self, row) -> Dict[str, Any]:
        return {
            "id": row["id"],
            "name": row["name"],
            "role": row["role"],
            "age": row["age"],
            "gender": row["gender"],
            "language": row["language"],
            "communication_style": row["communication_style"],
            "politeness": row["politeness"],
            "background": row["background"],
            "personality": row["personality"],
            "circumstances": row["circumstances"],
            "rules": row["rules"],
            "metadata": json.loads(row["metadata_json"] or "{}"),
            "is_demo": bool(row["is_demo"]),
            "created_at": row["created_at"],
            "updated_at": row["updated_at"],
        }

    def list_all(self) -> List[Dict[str, Any]]:
        with get_connection(self.db_path) as conn:
            rows = conn.execute("SELECT * FROM personas ORDER BY created_at DESC").fetchall()
        return [self._row_to_dict(r) for r in rows]

    def get(self, persona_id: str) -> Optional[Dict[str, Any]]:
        with get_connection(self.db_path) as conn:
            row = conn.execute("SELECT * FROM personas WHERE id = ?", (persona_id,)).fetchone()
        return self._row_to_dict(row) if row else None

    def create(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        persona_id = payload.get("id") or f"persona_{uuid.uuid4().hex[:10]}"
        now = _utc_now()
        with get_connection(self.db_path) as conn:
            conn.execute(
                """
                INSERT INTO personas
                (id, name, role, age, gender, language, communication_style, politeness, background, personality, circumstances, rules, metadata_json, is_demo, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    persona_id,
                    payload["name"],
                    payload["role"],
                    payload.get("age"),
                    payload.get("gender"),
                    payload.get("language", "English"),
                    payload.get("communication_style"),
                    payload.get("politeness"),
                    payload.get("background"),
                    payload.get("personality"),
                    payload.get("circumstances"),
                    payload.get("rules"),
                    json.dumps(payload.get("metadata", {})),
                    1 if payload.get("is_demo") else 0,
                    now,
                    now,
                ),
            )
        return self.get(persona_id)  # type: ignore[return-value]

    def update(self, persona_id: str, updates: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        existing = self.get(persona_id)
        if not existing:
            return None
        merged = {**existing, **{k: v for k, v in updates.items() if v is not None}}
        now = _utc_now()
        with get_connection(self.db_path) as conn:
            conn.execute(
                """
                UPDATE personas
                SET name=?, role=?, age=?, gender=?, language=?, communication_style=?, politeness=?,
                    background=?, personality=?, circumstances=?, rules=?, metadata_json=?, updated_at=?
                WHERE id=?
                """,
                (
                    merged["name"],
                    merged["role"],
                    merged["age"],
                    merged["gender"],
                    merged["language"],
                    merged["communication_style"],
                    merged["politeness"],
                    merged["background"],
                    merged["personality"],
                    merged["circumstances"],
                    merged["rules"],
                    json.dumps(merged.get("metadata", {})),
                    now,
                    persona_id,
                ),
            )
        return self.get(persona_id)

    def delete(self, persona_id: str) -> bool:
        with get_connection(self.db_path) as conn:
            cur = conn.execute("DELETE FROM personas WHERE id = ?", (persona_id,))
        return cur.rowcount > 0
