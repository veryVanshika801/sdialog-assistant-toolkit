# Evaluation package

The evaluation package is responsible for measuring dialogue quality separately from dialogue generation.

## Expected responsibilities

- Base scoring interfaces for a single dialog and dialogue flow.
- LLM-as-a-judge interfaces with an optional reasoning field.
- Deterministic metrics and embedding-based comparisons.
- Dataset-level aggregation and comparison utilities.

## Current status

This package is incomplete. The package-level imports currently expect evaluation classes that are not all implemented in the current workspace. In particular, the missing public interfaces include BaseDialogScore, BaseDialogFlowScore, and BaseLLMJudge.

The next implementation step is to reconstruct these interfaces from the professor-provided tests and documentation, then add implementations incrementally. Do not treat placeholder classes as completed evaluation functionality.
