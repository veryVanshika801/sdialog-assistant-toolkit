"""API contract tests for python_service (run with pytest when FastAPI is installed)."""
from __future__ import annotations

import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))


def test_health_probe_structure():
    from adapters.sdialog_adapter import probe_sdialog

    status = probe_sdialog()
    assert "package_available" in status
    assert "credentials_configured" in status
    assert isinstance(status["credentials_configured"], dict)


def test_fastapi_routes_when_available():
    try:
        from fastapi.testclient import TestClient  # type: ignore
        import app as service_app  # type: ignore
    except ImportError:
        return  # FastAPI not installed in this runtime environment

    os.environ["DEMO_MODE"] = "true"
    client = TestClient(service_app.app)
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"
