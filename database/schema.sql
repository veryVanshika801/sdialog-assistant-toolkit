-- SDialog Studio Relational Schema
-- Compatible with SQLite 3 and PostgreSQL (minor type mapping noted inline).

CREATE TABLE IF NOT EXISTS personas (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    role TEXT NOT NULL,
    age INTEGER,
    gender TEXT,
    language TEXT DEFAULT 'English',
    communication_style TEXT,
    politeness TEXT,
    background TEXT,
    personality TEXT,
    circumstances TEXT,
    rules TEXT,
    metadata_json TEXT DEFAULT '{}',
    is_demo INTEGER DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS agents (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    persona_id TEXT REFERENCES personas(id) ON DELETE SET NULL,
    model_name TEXT NOT NULL DEFAULT 'openai:gpt-4.1',
    system_prompt TEXT,
    first_utterance TEXT,
    temperature REAL DEFAULT 0.7,
    max_tokens INTEGER DEFAULT 512,
    tools_json TEXT DEFAULT '[]',
    orchestrators_json TEXT DEFAULT '[]',
    is_demo INTEGER DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS simulations (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    agent_a_id TEXT NOT NULL REFERENCES agents(id) ON DELETE CASCADE,
    agent_b_id TEXT NOT NULL REFERENCES agents(id) ON DELETE CASCADE,
    context_location TEXT,
    context_environment TEXT,
    context_circumstances TEXT,
    max_turns INTEGER NOT NULL DEFAULT 8,
    seed INTEGER,
    mode TEXT NOT NULL CHECK (mode IN ('sdialog', 'demo')) DEFAULT 'demo',
    status TEXT NOT NULL CHECK (status IN ('pending', 'running', 'completed', 'failed')) DEFAULT 'pending',
    error_message TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    completed_at TEXT
);

CREATE TABLE IF NOT EXISTS conversations (
    id TEXT PRIMARY KEY,
    simulation_id TEXT REFERENCES simulations(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    source_mode TEXT NOT NULL CHECK (source_mode IN ('sdialog', 'demo', 'imported')) DEFAULT 'demo',
    personas_json TEXT DEFAULT '{}',
    context_json TEXT DEFAULT '{}',
    turns_json TEXT NOT NULL DEFAULT '[]',
    events_json TEXT NOT NULL DEFAULT '[]',
    notes TEXT,
    turn_count INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS evaluation_results (
    id TEXT PRIMARY KEY,
    conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    metric_name TEXT NOT NULL,
    metric_type TEXT NOT NULL CHECK (metric_type IN ('judge_yesno', 'judge_score', 'tool_sequence', 'lexical', 'readability', 'custom')),
    score REAL,
    passed INTEGER,
    reason TEXT,
    source_mode TEXT NOT NULL CHECK (source_mode IN ('sdialog', 'demo')) DEFAULT 'demo',
    details_json TEXT DEFAULT '{}',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_agents_persona_id ON agents(persona_id);
CREATE INDEX IF NOT EXISTS idx_simulations_status ON simulations(status);
CREATE INDEX IF NOT EXISTS idx_conversations_simulation_id ON conversations(simulation_id);
CREATE INDEX IF NOT EXISTS idx_evaluations_conversation_id ON evaluation_results(conversation_id);
