"""Dialogue formatting, import, and export helpers."""
from __future__ import annotations

import json
from typing import Any, Dict, List

from storage.conversation_store import ConversationStore


class DialogueService:
    def __init__(self, store: ConversationStore) -> None:
        self.store = store

    def list_conversations(self) -> List[Dict[str, Any]]:
        return self.store.list_all()

    def get_conversation(self, conv_id: str) -> Dict[str, Any] | None:
        return self.store.get(conv_id)

    def delete_conversation(self, conv_id: str) -> bool:
        return self.store.delete(conv_id)

    def export_json(self, conv_id: str) -> str | None:
        conv = self.store.get(conv_id)
        if not conv:
            return None
        return json.dumps(conv, indent=2, ensure_ascii=False)

    def export_text(self, conv_id: str) -> str | None:
        conv = self.store.get(conv_id)
        if not conv:
            return None
        lines = [f"# {conv['title']} (source: {conv['source_mode']})", ""]
        for turn in conv.get("turns", []):
            lines.append(f"[{turn.get('speaker', 'Speaker')}] {turn.get('text', '')}")
        return "\n".join(lines)
