

# SDialog Studio

**A web-based workspace for building, managing, simulating, and evaluating AI agent conversations using the SDialog framework.**

SDialog Studio is an application built around the original [SDialog framework by Idiap](https://github.com/idiap/sdialog). It aims to make agent-based dialogue experimentation more accessible through a visual interface, structured workflows, and a dedicated workspace.

The project preserves the original SDialog source while adding a web application layer for managing agents, personas, simulations, conversations, and evaluations.

> **Project status:** Active development. The frontend, application backend, and demo simulation workflow are implemented. Integration with the live Python SDialog engine and external model providers is still being developed and validated.

---

## Overview

SDialog Studio brings different parts of the dialogue experimentation workflow into one interface.

Instead of working only through scripts and command-line tools, users can interact with a workspace to:

- Create and manage AI agents.
- Define personas and their characteristics.
- Configure dialogue simulation scenarios.
- Run demo simulations and inspect generated conversations.
- Review conversation turns and simulation events.
- Work with evaluation features.
- Explore analytics and workspace settings.

The application is designed to provide a more approachable interface while retaining the underlying SDialog framework.

## Features implemented so far

### 1. Web application interface
- Public landing page introducing SDialog Studio.
- Login and demo/first-run access flow.
- Protected application workspace.
- Dashboard with workspace information.
- Dedicated sections for agents, personas, simulations, conversations, evaluations, analytics, and settings.
- Reusable UI components and user-friendly interface messages.

### 2. Agent and persona management
- Interfaces for creating and managing agents.
- Persona creation and management workflows.
- Structured information for defining dialogue participants.

### 3. Simulation workflow
- Simulation configuration interface.
- Demo-mode simulation execution.
- Conversation generation for the demo workflow.
- Simulation history and conversation inspection.
- Context and scenario information associated with simulations.

### 4. Conversation and evaluation
- Conversation listing and inspection.
- Turn-level conversation information.
- Evaluation-related interfaces and backend routes.
- Analytics views for exploring application activity.

### 5. Backend and data handling
- Express-based application backend.
- API routes for workspace operations.
- Persistent file-based application storage.
- Python service communication layer.
- Error handling for unavailable external services.
- Environment-based configuration.

### 6. Original SDialog framework
- Original Idiap SDialog repository structure and source code retained.
- Python integration service created using FastAPI.
- Adapter layer developed to connect the application with SDialog.

---

## Technology stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, JavaScript |
| Backend | Node.js, Express |
| Python integration | Python, FastAPI |
| Dialogue framework | SDialog |
| Data storage | File-based persistent storage |
| Testing | Node.js test runner, frontend tests, Python compilation checks |
| Development tools | Git, GitHub, npm, VS Code |

## System architecture

The application is organized into three main layers:

```text
             SDialog Studio
                    |
          React + Vite Frontend
                    |
             Express Backend
                    |
          Python Integration API
                    |
             SDialog Framework
                    |
        External Model Providers
```

The frontend communicates with the Express backend, which handles application operations and coordinates with the Python integration service when SDialog functionality is required.

The Python service acts as the integration layer between the web application and the original SDialog framework.

## Project structure

```text
sdialog-studio/
│
├── frontend/             # React + Vite application
├── server/               # Express backend and API routes
├── python_service/       # FastAPI and SDialog integration
├── src/                  # Original SDialog source
├── tests/                # Project tests
├── examples/             # Example scripts and sample data
├── docs/                 # Original framework documentation
├── application_docs/     # SDialog Studio documentation
├── database/             # Database-related files
├── deployment/           # Deployment configurations
├── tutorials/            # Framework tutorials
│
├── package.json
├── pyproject.toml
├── requirements.txt
├── Makefile
└── README.md
```

## Getting started

### Prerequisites

- Node.js and npm
- Python 3.10 or compatible version supported by the project dependencies
- Git

### 1. Clone the repository

```bash
git clone https://github.com/veryVanshika801/sdialog-assistant-toolkit.git
cd sdialog-assistant-toolkit
```

### 2. Install backend dependencies

```bash
npm install
```

### 3. Install frontend dependencies

```bash
cd frontend
npm install
cd ..
```

### 4. Configure environment variables

Use the provided `.env.example` files as templates for local configuration.

Do not commit API keys, passwords, or actual `.env` files.

### 5. Build the frontend

```bash
cd frontend
npm run build
cd ..
```

### 6. Start the application

```bash
npm start
```

Check the application documentation for additional configuration and service-specific startup instructions.

## Testing

The repository includes tests and validation checks for different parts of the application.

Run the available root-level tests with:

```bash
npm test
```

The frontend also has its own build and test configuration. Python integration code can be checked using Python compilation checks.

Refer to `application_docs/` for component-specific instructions.

---

## Current development status

| Component | Current status |
|---|---|
| React frontend | Implemented |
| Landing page and workspace | Implemented |
| Express backend | Implemented |
| Agent and persona workflows | Implemented |
| Demo simulation workflow | Implemented |
| Conversation management | Implemented |
| Evaluation interfaces and routes | Implemented |
| Persistent application storage | Implemented |
| Python FastAPI integration layer | Developed |
| Live SDialog execution | Requires further integration and validation |
| External model provider configuration | Requires setup and validation |
| Production deployment | Not yet fully validated |

**Important distinction:** Demo simulations are not the same as live model-powered SDialog execution. The application is designed to distinguish between these modes rather than report a successful live run when the Python service is unavailable.

## Documentation

More detailed documentation is available in the `application_docs/` directory:

- `overview.md` — Application overview
- `architecture.md` — System architecture
- `installation.md` — Installation instructions
- `setup.md` — Configuration and setup
- `frontend.md` — Frontend structure
- `backend.md` — Backend structure
- `python_integration.md` — Python and SDialog integration
- `agents_and_personas.md` — Agent and persona workflows
- `simulations.md` — Simulation workflow
- `evaluation.md` — Evaluation features
- `model_configuration.md` — Model configuration
- `troubleshooting.md` — Common issues
- `demo_guide.md` — Demo workflow

## Project direction

The next development phase focuses on:

- Completing and validating live SDialog execution.
- Improving integration with external language model providers.
- Strengthening the connection between the visual workspace and the underlying SDialog framework.
- Expanding simulation and evaluation capabilities.
- Improving reliability, testing, and deployment readiness.

## Acknowledgements

This project builds upon the original **SDialog** framework developed by [Idiap Research Institute](https://www.idiap.ch/).

The original framework and its source are retained as part of this project.

---

**SDialog Studio — Making dialogue experimentation more accessible through a visual workspace.**

