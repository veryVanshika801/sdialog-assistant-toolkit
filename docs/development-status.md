# Development Status

This document tracks implementation progress. A module being present does not automatically mean its behaviour has passed the supplied tests.

## Implemented so far

- FastAPI backend with agent lifecycle, chat, and history routes.
- SQLite persistence for backend agents and messages.
- Offline demo mode for local backend demonstrations without an API key.
- Initial core implementations or updates for base models, personas, agents, dialogs, and generators.
- Evaluation package split into shared base interfaces and public implementations.
- Added evaluation interfaces for dialogue scores, dialogue-flow scores, and LLM judges.
- Added divergence helpers, sentence-transformer dialogue embeddings, reference-centroid similarity, and statistics aggregation.
- Project documentation for architecture, backend setup, and development status.

## Current focus

The evaluation package's missing public imports have been implemented. The next step is to pull the branch locally, run the supplied evaluation tests, and fix any runtime or compatibility issues they reveal.

## Remaining work

1. Run and fix the evaluation tests.
2. Verify package imports and the core dialog/persona tests.
3. Verify agent conversation behaviour, including context, tools, and orchestrators.
4. Compare generators and orchestrators against the supplied tests.
5. Review optional audio modules and identify which are required by the supplied tests.
6. Run the backend and server tests.
7. Verify configured LLM integration separately from offline demo mode.
8. Run the complete test suite and record the actual result.

## Verification checklist

- [ ] `import sdialog` succeeds in the local environment.
- [ ] Evaluation tests pass.
- [ ] Core dialog and persona tests pass.
- [ ] Agent and generator tests pass.
- [ ] Orchestrator tests pass.
- [ ] Backend demo tests pass.
- [ ] Server/API tests pass.
- [ ] Full test suite passes.

## Important distinction

The backend's offline demo mode is not a replacement for a real language model. Its responses are predictable demonstration responses. Likewise, evaluation interfaces and metrics still need to be checked against the supplied test suite before they can be considered complete.
