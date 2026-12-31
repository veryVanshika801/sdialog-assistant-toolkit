# SDialog Studio — Overview

SDialog Studio is a modular full-stack prototype built alongside the untouched original **SDialog** Python toolkit (`src/sdialog/`).

It provides a React + Vite + Tailwind frontend (`frontend/`), a Node.js Express application server (`server/`), and a Python FastAPI integration service (`python_service/`) that wraps the real `sdialog` package via `sdialog_adapter.py` alongside a clearly labelled deterministic demo adapter (`mock_adapter.py`).
