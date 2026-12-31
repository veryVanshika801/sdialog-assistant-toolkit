# Troubleshooting

## `pip3: executable file not found in $PATH`
Google AI Studio's runtime container provides Node.js 22 without `pip3`. Run `npm install && npm run build && npm run dev` for SDialog Studio instead of `pip3 install -r requirements.txt`.

## `Python integration service unavailable` (HTTP 503)
This is expected when running in explicit **SDialog Live** mode without a running `python_service` at `PYTHON_SERVICE_URL`. Start `uvicorn app:app --port 8000` inside `python_service/` in a Python environment, or switch to **Auto** / **Demo Mode**.

## Frontend missing (`503 Frontend bundle not built`)
Run `npm run build` from the repository root to compile `frontend/dist/`.
