# Python Integration (`python_service/`)

- `adapters/sdialog_adapter.py` imports the original `sdialog` package from `src/sdialog/` and executes real `Agent.dialog_with(...)`, `ToolSequenceValidator`, and `LLMJudgeYesNo` calls. It never fabricates results; if `sdialog` or model credentials are missing, it raises `SDialogUnavailableError` (HTTP 503).
- `adapters/mock_adapter.py` provides deterministic demonstration transcripts and heuristic evaluations clearly tagged `mode: "demo"` / `source_mode: "demo"`.
- `storage/` persists personas, agents, simulations, conversations, and evaluation results to SQLite using `database/schema.sql`.
