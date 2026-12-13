# Local backend demo

This API is a small demonstration layer around the SDialog package. It can run
without an LLM provider key using the clearly labelled `offline-demo` mode.

## Run locally

From the repository root:

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
pip install -e .
uvicorn backend.main:app --reload
```

Open http://127.0.0.1:8000/docs for the interactive API documentation.

## Demo flow

1. Check `GET /` and `GET /health`.
2. Create an agent with `POST /agents`:

```json
{
  "name": "Study Assistant",
  "system_prompt": "Explain programming concepts in simple steps."
}
```

3. Copy the returned agent `id` and send a message to
   `POST /agents/{agent_id}/chat`.
4. Read saved messages at `GET /agents/{agent_id}/history`.

Agents and chat history are stored in SQLite at `backend/data/sdialog.db`
(the database is created automatically). Set `SDIALOG_DB_PATH` to use another
location.

## Connect a language model

Set `SDIALOG_MODEL` to a supported provider/model identifier and set the
matching provider API key in your environment. For example:

```bash
export SDIALOG_MODEL="google:gemini-2.5-flash"
export GOOGLE_API_KEY="your-key"
uvicorn backend.main:app --reload
```

Supported providers depend on the optional LangChain integrations installed
from `requirements.txt`. Keep API keys in environment variables or a local
ignored `.env` file; never commit secrets.

**Important:** offline-demo mode is a deterministic API demonstration, not a
real language model. The backend currently stores agent definitions and
message history; it does not claim to implement every SDialog research feature.
