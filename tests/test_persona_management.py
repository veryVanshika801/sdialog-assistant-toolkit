"""Application tests for SDialog Studio persona management."""
from __future__ import annotations

import sys
import tempfile
from pathlib import Path

PY_SERVICE = Path(__file__).resolve().parents[1] / "python_service"
if str(PY_SERVICE) not in sys.path:
    sys.path.insert(0, str(PY_SERVICE))

from services.persona_service import PersonaService
from storage.database import init_database


def test_persona_crud_lifecycle():
    with tempfile.TemporaryDirectory() as tmp:
        db = str(Path(tmp) / "personas.db")
        init_database(db_path=db)
        svc = PersonaService(db_path=db)

        persona = svc.create(
            {
                "name": "Jordan Lee",
                "role": "Customer",
                "age": 34,
                "language": "English",
                "politeness": "high",
                "is_demo": True,
            }
        )
        assert persona["role"] == "Customer"
        updated = svc.update(persona["id"], {"communication_style": "concise"})
        assert updated is not None and updated["communication_style"] == "concise"
        assert svc.delete(persona["id"]) is True
