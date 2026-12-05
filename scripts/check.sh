#!/usr/bin/env sh
set -eu
cd "$(dirname "$0")/.."
docker compose run --rm --no-deps api sh -c 'ruff check app tests && ruff format --check app tests alembic && pytest -q'
npm --prefix frontend run lint
npm --prefix frontend run typecheck
npm --prefix frontend run test -- --exclude 'tests/**'
npm --prefix frontend run build
npm --prefix frontend run test:e2e
git diff --check
