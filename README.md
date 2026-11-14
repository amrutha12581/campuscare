# AI-Based College Complaint Management System

Monorepo starter for the complaint tracking platform. It records, routes, and tracks complaints; it does not resolve them. Product and security rules are in [AGENTS.md](AGENTS.md); the supplied use case document is extracted to [docs/requirements.md](docs/requirements.md).

## Requirements

- Python 3.11+
- Node.js 20+
- npm

## One-click setup

Windows: run `scripts\setup.bat` (or double-click it).

macOS/Linux: run `bash scripts/setup.sh` from the repo root.

## Start the app

Windows: run `scripts\start.bat`. It opens separate terminal windows for the API and Vite frontend.

macOS/Linux: run `bash scripts/start.sh`. It starts both services in the background and writes logs/PIDs under `.run/`.

The API health endpoint is `http://127.0.0.1:8000/health`, and the frontend is `http://127.0.0.1:5173`.

## Test/build

Windows: run `scripts\test.bat`.

macOS/Linux: run `bash scripts/test.sh`.

The test script runs the backend pytest suite and builds the frontend. Equivalent Make targets are `make setup`, `make start`, and `make test` (macOS/Linux).
