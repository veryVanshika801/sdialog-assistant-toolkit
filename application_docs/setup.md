# Setup

1. Copy `.env.example` to `.env`.
2. Configure `PYTHON_SERVICE_URL` if running `python_service` externally.
3. Supply LLM credentials (`OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `GOOGLE_API_KEY`, etc.) only on the server side.
4. Keep `DEMO_MODE=true` for offline exploration; set `DEMO_MODE=false` to enforce strict live SDialog calls only.
5. Run `npm run build && npm run dev` to launch the studio on `http://localhost:3000`.
