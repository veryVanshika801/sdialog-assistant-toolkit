"""SQLite persistence for evaluation results."""
from __future__ import annotations

import json
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from storage.database import get_connection


def _utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()


class EvaluationStore:
    def __init__(self, db_path: str | None = None) -> None:
        self.db_path = db_path

    def save_many(self, conversation_id: str, items: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        now = _utc_now()
        saved_ids: List[str] = []
        with get_connection(self.db_path) as conn:
            for item in items:
                eval_id = f"eval_{uuid.uuid4().hex[:10]}"
                saved_ids.append(eval_id)
                conn.execute(
                    """
                    INSERT INTO evaluation_results
                    (id, conversation_id, metric_name, metric_type, score, passed, reason, source_mode, details_json, created_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        eval_id,
                        conversation_id,
                        item["metric_name"],
                        item["metric_type"],
                        item.get("score"),
                        1 if item.get("passed") else 0 if item.get("passed") is not None else None,
                        item.get("reason", ""),
                        item.get("source_mode", "demo"),
                        json.dumps(item.get("details", {})),
                        now,
                    ),
                )
        return [r for r in (self.get(eid) for eid in saved_ids) if r is not None]

    def _row_to_dict(self, row) -> Dict[str, Any]:
        return {
            "id": row["id"],
            "conversation_id": row["conversation_id"],
            "metric_name": row["metric_name"],
            "metric_type": row["metric_type"],
            "score": row["score"],
            "passed": None if row["passed"] is None else bool(row["passed"]),
            "reason": row["reason"],
            "source_mode": row["source_mode"],
            "details": json.loads(row["details_json"] or "{}"),
            "created_at": row["created_at"],
        }

    def get(self, eval_id: str) -> Optional[Dict[str, Any]]:
        with get_connection(self.db_path) as conn:
            row = conn.execute("SELECT * FROM evaluation_results WHERE id = ?", (eval_id,)).fetchone()
        return self._row_to_dict(row) if row else None

    def list_all(self, conversation_id: Optional[str] = None) -> List[Dict[str, Any]]:
        with get_connection(self.db_path) as conn:
            if conversation_id:
                rows = conn.execute(
                    "SELECT * FROM evaluation_results WHERE conversation_id = ? ORDER BY created_at DESC",
                    (conversation_id,),
                ).fetchall()
            else:
                rows = conn.execute("SELECT * FROM evaluation_results ORDER BY created_at DESC").fetchall()
        return [self._row_to_dict(r) for r in rows]
