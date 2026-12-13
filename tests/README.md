# Test Suite Guide

Tests are organised by the part of SDialog they exercise.

| Test file | Area |
|---|---|
| test_sdialog.py | Dialog data structures and serialization |
| test_personas.py | Personas and context |
| test_agents.py | Agent behaviour and multi-agent conversations |
| test_generators.py | Persona and dialogue generation |
| test_orchestrators.py | Conversation flow rules |
| test_evaluation.py | Metrics, embedding helpers, and evaluation |
| test_server.py | Serving/API behaviour |
| test_audio.py | Optional audio functionality |
| test_datasets.py | Dataset helpers |
| test_util.py | Shared utility functions |
| test_backend_demo.py | Offline FastAPI backend lifecycle |

Run all tests from the repository root:

    pytest -q

Run one area while developing:

    pytest tests/test_evaluation.py -q

Tests that require remote model access should be mocked or explicitly gated; the default test run should not require a paid API key.
