"""FastAPI backend for the SDialog Assistant Toolkit.

The API works without external credentials in local demo mode. Set SDIALOG_MODEL
(and the matching provider API key) to enable an SDialog-backed model.
"""
from __future__ import annotations

import json
import os
import sqlite3
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Optional

from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

ROOT_DIR = Path(__file__).resolve().parent
DATA_DIR = ROOT_DIR / "data"
DB_PATH = Path(os.getenv("SDIALOG_DB_PATH", DATA_DIR / "sdialog.db"))
MODEL_NAME = os.getenv("SDIALOG_MODEL", "").strip()

app = FastAPI(
    title="SDialog Assistant Toolkit API",
    description="Create, manage, and chat with configurable SDialog agents.",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv(
        "SDIALOG_CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
    ).split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class AgentCreate(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    system_prompt: str = Field(min_length=1, max_length=8000)


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=8000)


def get_connection() -> sqlite3.Connection:
    """Return a SQLite connection and expose rows as dictionaries."""
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(DB_PATH, timeout=10)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    return connection


def initialize_database() -> None:
    """Create the small persistent store used by the demo API."""
    with get_connection() as connection:
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS agents (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                system_prompt TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
            """
        )
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS messages (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                agent_id TEXT NOT NULL,
                role TEXT NOT NULL CHECK(role IN ('user', 'assistant')),
                content TEXT NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY(agent_id) REFERENCES agents(id) ON DELETE CASCADE
            )
            """
        )


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def agent_to_dict(row: sqlite3.Row) -> dict:
    return {
        "id": row["id"],
        "name": row["name"],
        "system_prompt": row["system_prompt"],
        "created_at": row["created_at"],
    }


def demo_reply(agent_name: str, system_prompt: str, message: str) -> str:
    """Credential-free response so the API can be demonstrated offline.

    This is intentionally labelled demo behaviour, not an LLM response.
    """
    prompt_hint = system_prompt.strip().splitlines()[0][:180]
    return (
        f"Hi! I'm {agent_name}. I received your message: "
        f'"{message.strip()}". '
        f"My configured role is: {prompt_hint or 'general assistant'}. "
        "This is the local demo response. Set SDIALOG_MODEL and the matching "
        "provider API key to connect a real language model."
    )


def generate_reply(agent: dict, message: str) -> str:
    """Use SDialog when a model is configured; otherwise use offline demo mode."""
    if not MODEL_NAME:
        return demo_reply(agent["name"], agent["system_prompt"], message)

    try:
        from sdialog.agents import Agent as SDialogAgent
        from sdialog.personas import Persona

        live_agent = SDialogAgent(
            persona=Persona(name=agent["name"], role="AI assistant"),
            name=agent["name"],
            response_details=agent["system_prompt"],
            model=MODEL_NAME,
        )
        return str(live_agent(message))
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=(
                "The configured SDialog model could not be started. Check "
                "SDIALOG_MODEL, the provider API key, and installed dependencies. "
                f"Details: {type(exc).__name__}: {exc}"
            ),
        ) from exc


@app.on_event("startup")
def startup() -> None:
    initialize_database()


@app.get("/")
def home() -> dict:
    return {
        "message": "SDialog Assistant Toolkit API is running.",
        "mode": "model" if MODEL_NAME else "offline-demo",
        "docs": "/docs",
    }


@app.get("/health")
def health() -> dict:
    try:
        with get_connection() as connection:
            connection.execute("SELECT 1")
        return {"status": "healthy", "database": "connected"}
    except sqlite3.Error as exc:
        raise HTTPException(status_code=503, detail="Database unavailable") from exc


@app.post("/agents", status_code=status.HTTP_201_CREATED)
def create_agent(data: AgentCreate) -> dict:
    agent_id = str(uuid.uuid4())
    created_at = now_iso()
    with get_connection() as connection:
        connection.execute(
            "INSERT INTO agents (id, name, system_prompt, created_at) VALUES (?, ?, ?, ?)",
            (agent_id, data.name.strip(), data.system_prompt.strip(), created_at),
        )
        row = connection.execute(
            "SELECT * FROM agents WHERE id = ?", (agent_id,)
        ).fetchone()
    return agent_to_dict(row)


@app.get("/agents")
def get_agents() -> list[dict]:
    with get_connection() as connection:
        rows = connection.execute(
            "SELECT * FROM agents ORDER BY created_at DESC"
        ).fetchall()
    return [agent_to_dict(row) for row in rows]


@app.get("/agents/{agent_id}")
def get_agent(agent_id: str) -> dict:
    with get_connection() as connection:
        row = connection.execute(
            "SELECT * FROM agents WHERE id = ?", (agent_id,)
        ).fetchone()
    if row is None:
        raise HTTPException(status_code=404, detail="Agent not found")
    return agent_to_dict(row)


@app.delete("/agents/{agent_id}")
def delete_agent(agent_id: str) -> dict:
    with get_connection() as connection:
        cursor = connection.execute("DELETE FROM agents WHERE id = ?", (agent_id,))
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Agent not found")
    return {"message": "Agent deleted", "id": agent_id}


@app.post("/agents/{agent_id}/chat")
def chat(agent_id: str, data: ChatRequest) -> dict:
    with get_connection() as connection:
        row = connection.execute(
            "SELECT * FROM agents WHERE id = ?", (agent_id,)
        ).fetchone()
    if row is None:
        raise HTTPException(status_code=404, detail="Agent not found")

    agent = agent_to_dict(row)
    reply = generate_reply(agent, data.message)

    with get_connection() as connection:
        connection.executemany(
            """
            INSERT INTO messages (agent_id, role, content, created_at)
            VALUES (?, ?, ?, ?)
            """,
            [
                (agent_id, "user", data.message.strip(), now_iso()),
                (agent_id, "assistant", reply, now_iso()),
            ],
        )

    return {
        "agent_id": agent_id,
        "reply": reply,
        "mode": "model" if MODEL_NAME else "offline-demo",
    }


@app.get("/agents/{agent_id}/history")
def get_history(agent_id: str) -> list[dict]:
    with get_connection() as connection:
        exists = connection.execute(
            "SELECT 1 FROM agents WHERE id = ?", (agent_id,)
        ).fetchone()
        if exists is None:
            raise HTTPException(status_code=404, detail="Agent not found")
        rows = connection.execute(
            """
            SELECT role, content, created_at
            FROM messages WHERE agent_id = ? ORDER BY id
            """,
            (agent_id,),
        ).fetchall()
    return [dict(row) for row in rows]


@app.delete("/agents/{agent_id}/history")
def clear_history(agent_id: str) -> dict:
    with get_connection() as connection:
        exists = connection.execute(
            "SELECT 1 FROM agents WHERE id = ?", (agent_id,)
        ).fetchone()
        if exists is None:
            raise HTTPException(status_code=404, detail="Agent not found")
        connection.execute("DELETE FROM messages WHERE agent_id = ?", (agent_id,))
    return {"message": "Chat history cleared", "agent_id": agent_id}
