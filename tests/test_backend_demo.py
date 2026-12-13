from fastapi.testclient import TestClient

from backend import main


def test_offline_demo_agent_lifecycle(tmp_path, monkeypatch):
    database_path = tmp_path / "demo.db"
    monkeypatch.setattr(main, "DB_PATH", database_path)
    monkeypatch.setattr(main, "DATA_DIR", tmp_path)
    monkeypatch.setattr(main, "MODEL_NAME", "")

    with TestClient(main.app) as client:
        health = client.get("/health")
        assert health.status_code == 200
        assert health.json()["status"] == "healthy"

        created = client.post(
            "/agents",
            json={
                "name": "Study Assistant",
                "system_prompt": "Explain topics simply.",
            },
        )
        assert created.status_code == 201
        agent_id = created.json()["id"]

        reply = client.post(
            f"/agents/{agent_id}/chat",
            json={"message": "Explain recursion"},
        )
        assert reply.status_code == 200
        assert reply.json()["mode"] == "offline-demo"
        assert "Explain recursion" in reply.json()["reply"]

        history = client.get(f"/agents/{agent_id}/history")
        assert history.status_code == 200
        assert [item["role"] for item in history.json()] == ["user", "assistant"]

        deleted = client.delete(f"/agents/{agent_id}")
        assert deleted.status_code == 200
        assert client.get(f"/agents/{agent_id}").status_code == 404


def test_chat_unknown_agent_returns_404(tmp_path, monkeypatch):
    monkeypatch.setattr(main, "DB_PATH", tmp_path / "missing.db")
    monkeypatch.setattr(main, "DATA_DIR", tmp_path)

    with TestClient(main.app) as client:
        response = client.post(
            "/agents/not-a-real-agent/chat",
            json={"message": "hello"},
        )
        assert response.status_code == 404
