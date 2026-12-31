# Architecture

```text
Browser (React / Vite — frontend/)
        │  HTTP (/api/*)
        ▼
Express Application Server (server/index.js — Port 3000)
        │  HTTP Bridge (server/services/pythonBridge.js)
        ▼
FastAPI Python Service (python_service/app.py — Port 8000)
   ├── adapters/sdialog_adapter.py  ──► Original src/sdialog package
   └── adapters/mock_adapter.py     ──► Clearly labelled Demo Mode
        │
        ▼
SQLite Storage (database/schema.sql)
```

In environments without `pip3` or a running Python service (such as Google AI Studio's Node.js container), `server/` serves the built React app on port 3000, honestly reports the Python bridge as unreachable in `/api/health`, returns HTTP 503 for explicit `mode: "sdialog"` calls, and provides explicitly labelled `source_mode: "demo"` fallback behavior when `DEMO_MODE=true`.
