
"""FastAPI backend for the SDialog Assistant Toolkit."""

from __future__ import annotations

import logging
import os
import sqlite3
import uuid

from contextlib import asynccontextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Optional

from fastapi import FastAPI, HTTPException, Query, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field


# ============================================================
# CONFIGURATION
# ============================================================

ROOT_DIR = Path(__file__).resolve().parent
DATA_DIR = ROOT_DIR / "data"

DB_PATH = Path(
    os.getenv("SDIALOG_DB_PATH", str(DATA_DIR / "sdialog.db"))
)

MODEL_NAME = os.getenv("SDIALOG_MODEL", "").strip()

CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "SDIALOG_CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173",
    ).split(",")
    if origin.strip()
]

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


# ============================================================
# PYDANTIC MODELS
# ============================================================

class AgentCreate(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    system_prompt: str = Field(min_length=1, max_length=8000)


class AgentUpdate(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    system_prompt: str = Field(min_length=1, max_length=8000)


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=8000)
    conversation_id: Optional[str] = None


class ConversationCreate(BaseModel):
    title: str = Field(default="New conversation", min_length=1, max_length=120)


# ============================================================
# DATABASE CONNECTION
# ============================================================

def get_connection() -> sqlite3.Connection:
    """Create a SQLite database connection."""

    DB_PATH.parent.mkdir(parents=True, exist_ok=True)

    connection = sqlite3.connect(
        DB_PATH,
        timeout=10,
    )

    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    connection.execute("PRAGMA busy_timeout = 10000")

    return connection


def now_iso() -> str:
    """Return the current UTC timestamp."""

    return datetime.now(timezone.utc).isoformat()


# ============================================================
# DATABASE INITIALIZATION AND MIGRATIONS
# ============================================================

def initialize_database() -> None:
    """
    Initialize database tables.

    Existing agents and messages are preserved.
    Older databases are upgraded automatically.
    """

    with get_connection() as connection:

        connection.execute("PRAGMA journal_mode = WAL")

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
            CREATE TABLE IF NOT EXISTS conversations (
                id TEXT PRIMARY KEY,
                agent_id TEXT NOT NULL,
                title TEXT NOT NULL,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                FOREIGN KEY(agent_id)
                    REFERENCES agents(id) ON DELETE CASCADE
            )
            """
        )

        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS messages (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                agent_id TEXT NOT NULL,
                role TEXT NOT NULL
                    CHECK(role IN ('user', 'assistant')),
                content TEXT NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY(agent_id)
                    REFERENCES agents(id) ON DELETE CASCADE
            )
            """
        )

        # Check whether the old messages table needs migration.
        columns = {
            row["name"]
            for row in connection.execute(
                "PRAGMA table_info(messages)"
            ).fetchall()
        }

        if "conversation_id" not in columns:
            connection.execute(
                """
                ALTER TABLE messages
                ADD COLUMN conversation_id TEXT
                REFERENCES conversations(id) ON DELETE CASCADE
                """
            )

        # Create a default conversation for each existing agent.
        agents = connection.execute(
            "SELECT id FROM agents"
        ).fetchall()

        for agent in agents:

            existing = connection.execute(
                """
                SELECT id FROM conversations
                WHERE agent_id = ?
                ORDER BY created_at
                LIMIT 1
                """,
                (agent["id"],),
            ).fetchone()

            if existing is None:

                conversation_id = str(uuid.uuid4())
                timestamp = now_iso()

                connection.execute(
                    """
                    INSERT INTO conversations
                    (id, agent_id, title, created_at, updated_at)
                    VALUES (?, ?, ?, ?, ?)
                    """,
                    (
                        conversation_id,
                        agent["id"],
                        "Default conversation",
                        timestamp,
                        timestamp,
                    ),
                )

                existing = {"id": conversation_id}

            # Attach older messages to the default conversation.
            connection.execute(
                """
                UPDATE messages
                SET conversation_id = ?
                WHERE agent_id = ?
                AND conversation_id IS NULL
                """,
                (
                    existing["id"],
                    agent["id"],
                ),
            )

        connection.execute(
            """
            CREATE INDEX IF NOT EXISTS idx_messages_agent
            ON messages(agent_id)
            """
        )

        connection.execute(
            """
            CREATE INDEX IF NOT EXISTS idx_messages_conversation
            ON messages(conversation_id)
            """
        )

        connection.execute(
            """
            CREATE INDEX IF NOT EXISTS idx_conversations_agent
            ON conversations(agent_id)
            """
        )

        logger.info("Database initialized successfully.")


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Initialize the database when the application starts."""

    initialize_database()
    yield


# ============================================================
# FASTAPI APPLICATION
# ============================================================

app = FastAPI(
    title="SDialog Assistant Toolkit API",
    description=(
        "A platform to create, configure, manage, "
        "chat with and monitor AI assistants."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ============================================================
# DATABASE HELPERS
# ============================================================

def agent_to_dict(row: sqlite3.Row) -> dict:
    """Convert an agent row into a dictionary."""

    return {
        "id": row["id"],
        "name": row["name"],
        "system_prompt": row["system_prompt"],
        "created_at": row["created_at"],
    }


def conversation_to_dict(row: sqlite3.Row) -> dict:
    """Convert a conversation row into a dictionary."""

    return {
        "id": row["id"],
        "agent_id": row["agent_id"],
        "title": row["title"],
        "created_at": row["created_at"],
        "updated_at": row["updated_at"],
    }


def get_agent_or_404(agent_id: str) -> dict:
    """Find an agent or return 404."""

    with get_connection() as connection:

        row = connection.execute(
            "SELECT * FROM agents WHERE id = ?",
            (agent_id,),
        ).fetchone()

    if row is None:
        raise HTTPException(
            status_code=404,
            detail="Agent not found",
        )

    return agent_to_dict(row)


def get_conversation_or_404(
    agent_id: str,
    conversation_id: str,
) -> dict:
    """Find a conversation belonging to an agent."""

    with get_connection() as connection:

        row = connection.execute(
            """
            SELECT * FROM conversations
            WHERE id = ? AND agent_id = ?
            """,
            (conversation_id, agent_id),
        ).fetchone()

    if row is None:
        raise HTTPException(
            status_code=404,
            detail="Conversation not found",
        )

    return conversation_to_dict(row)


def get_default_conversation(agent_id: str) -> dict:
    """Get or create an agent's default conversation."""

    with get_connection() as connection:

        row = connection.execute(
            """
            SELECT * FROM conversations
            WHERE agent_id = ?
            ORDER BY created_at
            LIMIT 1
            """,
            (agent_id,),
        ).fetchone()

        if row is None:

            conversation_id = str(uuid.uuid4())
            timestamp = now_iso()

            connection.execute(
                """
                INSERT INTO conversations
                (id, agent_id, title, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?)
                """,
                (
                    conversation_id,
                    agent_id,
                    "Default conversation",
                    timestamp,
                    timestamp,
                ),
            )

            row = connection.execute(
                """
                SELECT * FROM conversations WHERE id = ?
                """,
                (conversation_id,),
            ).fetchone()

    return conversation_to_dict(row)


def get_conversation_history(
    agent_id: str,
    conversation_id: Optional[str] = None,
) -> list[dict]:
    """Retrieve messages for an agent or a specific conversation."""

    with get_connection() as connection:

        if conversation_id:

            rows = connection.execute(
                """
                SELECT id, role, content, created_at, conversation_id
                FROM messages
                WHERE agent_id = ? AND conversation_id = ?
                ORDER BY id
                """,
                (agent_id, conversation_id),
            ).fetchall()

        else:

            rows = connection.execute(
                """
                SELECT id, role, content, created_at, conversation_id
                FROM messages
                WHERE agent_id = ?
                ORDER BY id
                """,
                (agent_id,),
            ).fetchall()

    return [dict(row) for row in rows]


# ============================================================
# AI RESPONSE GENERATION
# ============================================================

def demo_reply(
    agent_name: str,
    system_prompt: str,
    message: str,
) -> str:
    """
    Generate a clearly labelled offline demo response.

    This is not a real language-model response.
    """

    prompt_hint = system_prompt.strip().splitlines()[0][:180]

    return (
        f"Hi! I'm {agent_name}. "
        f'I received your message: "{message.strip()}". '
        f"My configured role is: "
        f"{prompt_hint or 'general assistant'}. "
        "This is the local demo response. "
        "Configure SDIALOG_MODEL and the matching provider "
        "API key to connect a real language model."
    )


def generate_reply(
    agent: dict,
    message: str,
    history: list[dict],
) -> str:
    """
    Generate a response using the SDialog Agent.

    Previous messages from the selected conversation are
    restored into the agent's memory.
    """

    if not MODEL_NAME:

        return demo_reply(
            agent["name"],
            agent["system_prompt"],
            message,
        )

    try:

        from langchain_core.messages import (
            HumanMessage,
            AIMessage,
        )

        from sdialog.agents import Agent as SDialogAgent
        from sdialog.personas import Persona

        live_agent = SDialogAgent(
            persona=Persona(
                name=agent["name"],
                role="AI assistant",
            ),
            name=agent["name"],
            response_details=agent["system_prompt"],
            model=MODEL_NAME,
        )

        restored_memory = []

        for item in history:

            if item["role"] == "user":

                restored_memory.append(
                    HumanMessage(content=item["content"])
                )

            elif item["role"] == "assistant":

                restored_memory.append(
                    AIMessage(content=item["content"])
                )

        live_agent.memory = restored_memory

        reply = live_agent(message)

        if not isinstance(reply, str):
            reply = str(reply)

        return reply

    except Exception as exc:

        logger.exception("SDialog model generation failed.")

        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=(
                "The configured SDialog model could not generate "
                "a response. Check the model name, provider API key "
                "and installed dependencies. "
                f"Error type: {type(exc).__name__}"
            ),
        ) from exc


# ============================================================
# GENERAL AND HEALTH ENDPOINTS
# ============================================================

@app.get("/")
def home() -> dict:
    """API welcome endpoint."""

    return {
        "message": "SDialog Assistant Toolkit API is running.",
        "version": "1.0.0",
        "mode": "model" if MODEL_NAME else "offline-demo",
        "docs": "/docs",
    }


@app.get("/health")
def health() -> dict:
    """Check application and database health."""

    try:

        with get_connection() as connection:
            connection.execute("SELECT 1")

        return {
            "status": "healthy",
            "database": "connected",
        }

    except sqlite3.Error as exc:

        logger.exception("Database health check failed.")

        raise HTTPException(
            status_code=503,
            detail="Database unavailable",
        ) from exc


@app.get("/config")
def get_config() -> dict:
    """Return safe application configuration information."""

    return {
        "application": "SDialog Assistant Toolkit",
        "version": "1.0.0",
        "mode": "model" if MODEL_NAME else "offline-demo",
        "model_configured": bool(MODEL_NAME),
        "database": "SQLite",
    }


# ============================================================
# DASHBOARD STATISTICS
# ============================================================

@app.get("/stats")
def get_stats() -> dict:
    """Return statistics for the dashboard."""

    with get_connection() as connection:

        agents = connection.execute(
            "SELECT COUNT(*) AS total FROM agents"
        ).fetchone()["total"]

        conversations = connection.execute(
            "SELECT COUNT(*) AS total FROM conversations"
        ).fetchone()["total"]

        messages = connection.execute(
            "SELECT COUNT(*) AS total FROM messages"
        ).fetchone()["total"]

    return {
        "total_agents": agents,
        "total_conversations": conversations,
        "total_messages": messages,
        "mode": "model" if MODEL_NAME else "offline-demo",
    }


# ============================================================
# AGENT MANAGEMENT
# ============================================================

@app.post(
    "/agents",
    status_code=status.HTTP_201_CREATED,
)
def create_agent(data: AgentCreate) -> dict:
    """Create a new AI agent."""

    name = data.name.strip()
    system_prompt = data.system_prompt.strip()

    if not name or not system_prompt:

        raise HTTPException(
            status_code=422,
            detail="Name and system prompt cannot be empty.",
        )

    agent_id = str(uuid.uuid4())
    timestamp = now_iso()

    with get_connection() as connection:

        connection.execute(
            """
            INSERT INTO agents
            (id, name, system_prompt, created_at)
            VALUES (?, ?, ?, ?)
            """,
            (
                agent_id,
                name,
                system_prompt,
                timestamp,
            ),
        )

        conversation_id = str(uuid.uuid4())

        connection.execute(
            """
            INSERT INTO conversations
            (id, agent_id, title, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?)
            """,
            (
                conversation_id,
                agent_id,
                "Default conversation",
                timestamp,
                timestamp,
            ),
        )

        row = connection.execute(
            "SELECT * FROM agents WHERE id = ?",
            (agent_id,),
        ).fetchone()

    return agent_to_dict(row)


@app.get("/agents")
def get_agents() -> list[dict]:
    """Get all configured agents."""

    with get_connection() as connection:

        rows = connection.execute(
            """
            SELECT * FROM agents
            ORDER BY created_at DESC
            """
        ).fetchall()

    return [agent_to_dict(row) for row in rows]


@app.get("/agents/{agent_id}")
def get_agent(agent_id: str) -> dict:
    """Get details of one agent."""

    return get_agent_or_404(agent_id)


@app.put("/agents/{agent_id}")
def update_agent(
    agent_id: str,
    data: AgentUpdate,
) -> dict:
    """Update an agent's name and system prompt."""

    get_agent_or_404(agent_id)

    name = data.name.strip()
    system_prompt = data.system_prompt.strip()

    if not name or not system_prompt:

        raise HTTPException(
            status_code=422,
            detail="Name and system prompt cannot be empty.",
        )

    with get_connection() as connection:

        connection.execute(
            """
            UPDATE agents
            SET name = ?, system_prompt = ?
            WHERE id = ?
            """,
            (
                name,
                system_prompt,
                agent_id,
            ),
        )

        row = connection.execute(
            "SELECT * FROM agents WHERE id = ?",
            (agent_id,),
        ).fetchone()

    return agent_to_dict(row)


@app.delete("/agents/{agent_id}")
def delete_agent(agent_id: str) -> dict:
    """Delete an agent and its related data."""

    with get_connection() as connection:

        cursor = connection.execute(
            "DELETE FROM agents WHERE id = ?",
            (agent_id,),
        )

        if cursor.rowcount == 0:

            raise HTTPException(
                status_code=404,
                detail="Agent not found",
            )

    return {
        "message": "Agent deleted successfully.",
        "id": agent_id,
    }


# ============================================================
# CONVERSATION MANAGEMENT
# ============================================================

@app.post(
    "/agents/{agent_id}/conversations",
    status_code=status.HTTP_201_CREATED,
)
def create_conversation(
    agent_id: str,
    data: ConversationCreate,
) -> dict:
    """Create a new conversation for an agent."""

    get_agent_or_404(agent_id)

    title = data.title.strip()

    if not title:

        raise HTTPException(
            status_code=422,
            detail="Conversation title cannot be empty.",
        )

    conversation_id = str(uuid.uuid4())
    timestamp = now_iso()

    with get_connection() as connection:

        connection.execute(
            """
            INSERT INTO conversations
            (id, agent_id, title, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?)
            """,
            (
                conversation_id,
                agent_id,
                title,
                timestamp,
                timestamp,
            ),
        )

        row = connection.execute(
            """
            SELECT * FROM conversations WHERE id = ?
            """,
            (conversation_id,),
        ).fetchone()

    return conversation_to_dict(row)


@app.get("/agents/{agent_id}/conversations")
def get_conversations(agent_id: str) -> list[dict]:
    """List all conversations belonging to an agent."""

    get_agent_or_404(agent_id)

    with get_connection() as connection:

        rows = connection.execute(
            """
            SELECT * FROM conversations
            WHERE agent_id = ?
            ORDER BY updated_at DESC
            """,
            (agent_id,),
        ).fetchall()

    return [
        conversation_to_dict(row)
        for row in rows
    ]


@app.get(
    "/agents/{agent_id}/conversations/{conversation_id}"
)
def get_conversation(
    agent_id: str,
    conversation_id: str,
) -> dict:
    """Get one conversation."""

    return get_conversation_or_404(
        agent_id,
        conversation_id,
    )


@app.delete(
    "/agents/{agent_id}/conversations/{conversation_id}"
)
def delete_conversation(
    agent_id: str,
    conversation_id: str,
) -> dict:
    """Delete a conversation and its messages."""

    get_conversation_or_404(
        agent_id,
        conversation_id,
    )

    with get_connection() as connection:

        connection.execute(
            """
            DELETE FROM messages
            WHERE conversation_id = ?
            """,
            (conversation_id,),
        )

        connection.execute(
            """
            DELETE FROM conversations
            WHERE id = ? AND agent_id = ?
            """,
            (
                conversation_id,
                agent_id,
            ),
        )

    return {
        "message": "Conversation deleted successfully.",
        "conversation_id": conversation_id,
    }


# ============================================================
# CHAT
# ============================================================

@app.post("/agents/{agent_id}/chat")
def chat(
    agent_id: str,
    data: ChatRequest,
) -> dict:
    """Send a message to an agent and save the response."""

    agent = get_agent_or_404(agent_id)

    message = data.message.strip()

    if not message:

        raise HTTPException(
            status_code=422,
            detail="Message cannot be empty.",
        )

    # Use the selected conversation or the default one.
    if data.conversation_id:

        conversation = get_conversation_or_404(
            agent_id,
            data.conversation_id,
        )

    else:

        conversation = get_default_conversation(agent_id)

    conversation_id = conversation["id"]

    history = get_conversation_history(
        agent_id,
        conversation_id,
    )

    reply = generate_reply(
        agent,
        message,
        history,
    )

    timestamp = now_iso()

    # Save both messages only after successful generation.
    with get_connection() as connection:

        connection.executemany(
            """
            INSERT INTO messages
            (agent_id, role, content, created_at, conversation_id)
            VALUES (?, ?, ?, ?, ?)
            """,
            [
                (
                    agent_id,
                    "user",
                    message,
                    timestamp,
                    conversation_id,
                ),
                (
                    agent_id,
                    "assistant",
                    reply,
                    timestamp,
                    conversation_id,
                ),
            ],
        )

        connection.execute(
            """
            UPDATE conversations
            SET updated_at = ?
            WHERE id = ?
            """,
            (
                timestamp,
                conversation_id,
            ),
        )

    return {
        "agent_id": agent_id,
        "conversation_id": conversation_id,
        "message": message,
        "reply": reply,
        "mode": "model" if MODEL_NAME else "offline-demo",
        "created_at": timestamp,
    }


# ============================================================
# CHAT HISTORY
# ============================================================

@app.get("/agents/{agent_id}/history")
def get_history(
    agent_id: str,
    conversation_id: Optional[str] = Query(default=None),
) -> list[dict]:
    """
    Retrieve chat history.

    Without conversation_id, returns all messages for the agent.
    With conversation_id, returns only that conversation.
    """

    get_agent_or_404(agent_id)

    if conversation_id:

        get_conversation_or_404(
            agent_id,
            conversation_id,
        )

    return get_conversation_history(
        agent_id,
        conversation_id,
    )


@app.delete("/agents/{agent_id}/history")
def clear_history(
    agent_id: str,
    conversation_id: Optional[str] = Query(default=None),
) -> dict:
    """
    Clear chat history.

    If a conversation ID is supplied, only that conversation
    is cleared. Otherwise, all agent messages are cleared.
    """

    get_agent_or_404(agent_id)

    with get_connection() as connection:

        if conversation_id:

            get_conversation_or_404(
                agent_id,
                conversation_id,
            )

            connection.execute(
                """
                DELETE FROM messages
                WHERE agent_id = ? AND conversation_id = ?
                """,
                (
                    agent_id,
                    conversation_id,
                ),
            )

        else:

            connection.execute(
                """
                DELETE FROM messages
                WHERE agent_id = ?
                """,
                (agent_id,),
            )

    return {
        "message": "Chat history cleared successfully.",
        "agent_id": agent_id,
        "conversation_id": conversation_id,
    }
