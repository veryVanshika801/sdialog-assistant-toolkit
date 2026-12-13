# Development Status

This document records the current state of the restoration and backend work. A file being present does not by itself mean its behaviour has passed the original tests.

## Implemented so far

- FastAPI backend skeleton with agent lifecycle, chat, and history routes.
- SQLite persistence for backend agents and messages.
- Offline demo mode for basic backend demonstrations without an API key.
- Initial implementations or updates for base models, personas, agents, dialogs, and generators.
- A starter backend test file covering basic offline agent lifecycle behaviour.
- Project documentation describing the architecture and backend API.

## Current blocker

The package import currently fails in the evaluation package. The top-level package imports evaluation names such as BaseDialogScore, BaseDialogFlowScore, and BaseLLMJudge, but the current evaluation module does not yet provide the complete expected public interface.

Earlier, evaluation also imported Dialog through the top-level sdialog package while that package was still initializing. That created a circular import. The import path needs to use a safe module-level dependency structure.

## Remaining work

1. Complete the evaluation base classes and public exports.
2. Compare each core module with the supplied project tests and documentation.
3. Verify agent conversation behaviour, including context, tools, and orchestrators.
4. Restore package structure and functionality for generators and orchestrators where needed.
5. Review optional audio modules and identify which are required by the supplied tests.
6. Run the original test suite and fix failures one by one.
7. Verify configured LLM integration separately from offline demo mode.
8. Update documentation only when the corresponding behaviour is implemented and tested.

## Verification checklist

- [ ] import sdialog succeeds.
- [ ] Core dialog and persona tests pass.
- [ ] Agent and generator tests pass.
- [ ] Orchestrator tests pass.
- [ ] Evaluation tests pass.
- [ ] Backend demo tests pass.
- [ ] Server/API tests pass.
- [ ] Full test suite passes.

## Important distinction

The backend's offline demo mode is not a replacement for a real language model. It is a predictable local demonstration path. Likewise, current module implementations are a work in progress until they pass the supplied test suite.
