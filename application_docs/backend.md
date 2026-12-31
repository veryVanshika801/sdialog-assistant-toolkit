# Backend (`server/`)

The Express server (`server/index.js`) handles validation, error responses, static serving of `frontend/dist`, and proxying to `python_service/` via `server/services/pythonBridge.js`.

## Endpoints
- `GET /api/health` and `GET /api/health/config`
- `GET/POST /api/agents`, `PUT/DELETE /api/agents/:id`
- `GET/POST /api/personas`, `PUT/DELETE /api/personas/:id`
- `GET/POST /api/simulations`
- `GET /api/conversations`, `GET/DELETE /api/conversations/:id`, `GET /api/conversations/:id/export?format=json|txt`
- `GET/POST /api/evaluations`
- `GET /api/analytics`

Credentials are never returned in API responses.
