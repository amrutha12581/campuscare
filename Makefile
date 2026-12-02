.PHONY: setup start test backend-test frontend-test lint build verify

setup:
	bash scripts/setup.sh

start:
	bash scripts/start.sh

test:
	bash scripts/test.sh

backend-test:
	cd backend && .venv/bin/python -m pytest -q

frontend-test:
	cd frontend && npm test

lint:
	cd backend && .venv/bin/ruff check app tests && .venv/bin/mypy app
	cd frontend && npm run lint

build:
	cd frontend && npm run build

verify: backend-test frontend-test lint build
