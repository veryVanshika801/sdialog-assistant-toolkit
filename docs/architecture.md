# Architecture Overview

SDialog separates the work of defining an AI participant, generating its messages, storing the resulting conversation, and evaluating the result.

## High-level flow

    Persona and Context
            |
            v
          Agent <----- FastAPI Backend
            |
            v
       Orchestrator
            |
            v
      Language Model
            |
            v
          Dialog
          /    \
         v      v
    Evaluation  Storage / Dataset

## Main components

### Persona and context
A persona describes who an agent is: its name, role, and communication characteristics. Context supplies information relevant to a particular conversation.

### Agent
An agent is one participant in a conversation. It uses its persona and configured model to produce responses. In a multi-agent dialogue, two or more agents can take turns.

### Dialog
A dialog is the structured record of a conversation. It stores turns and may also store events, instructions, context, and metadata. Keeping this structure separate makes conversations easier to save, inspect, and evaluate.

### Generator
Generators create structured inputs or conversations. They help produce varied personas and dialogue examples without manually writing every item.

### Orchestrator
An orchestrator applies rules to guide the flow of a conversation—for example, asking an agent to keep a response short or follow a particular interaction rule.

### Evaluation
Evaluation components inspect generated conversations and produce scores or summaries. Metrics can be deterministic; LLM judges can use a configured model. Evaluation is a separate stage so generation and quality measurement are not mixed together.

### Backend API
The FastAPI backend exposes selected toolkit operations over HTTP. A frontend or another application can send requests to create agents, chat, and retrieve stored history. The backend's offline demo mode supports basic local testing without a model API key.

## Current implementation map

    src/sdialog/
    ├── agents.py          # Agent behaviour
    ├── base.py            # Shared model and generator base classes
    ├── config.py          # Toolkit configuration
    ├── datasets.py        # Dataset helpers
    ├── dialog.py          # Dialog, Turn, Event, Instruction, Context
    ├── evaluation/        # Evaluation components (being completed)
    ├── generators.py      # Dialogue/persona generation
    ├── orchestrators.py   # Conversation flow rules
    ├── personas.py        # Persona and context definitions
    ├── server.py          # Library serving integration
    └── audio/             # Optional audio modules (being restored)

This is the current workspace layout. Some modules are still being restored and the full package is not yet verified against all supplied tests.
