# Simulations

From `/simulation`, choose Agent A, Agent B, location, environment, circumstances, max turns, seed, and execution mode:

- **Auto**: Calls the live Python SDialog service if reachable; otherwise uses labelled Demo Mode when `DEMO_MODE=true`.
- **Demo Mode**: Always runs deterministic simulation clearly marked as demonstration data.
- **SDialog Live**: Requires the Python service and fails honestly with HTTP 503 if unavailable.
