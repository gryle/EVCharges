#!/bin/bash
# Prepares Claude Code cloud sessions: a local PostgreSQL and the project's dependencies.
set -euo pipefail

[ "${CLAUDE_CODE_REMOTE:-}" = "true" ] || exit 0
cd "$CLAUDE_PROJECT_DIR"

service postgresql start >&2
timeout 30 sh -c 'until pg_isready -q -h localhost; do sleep 1; done'
as_postgres() { su postgres -c "psql -qtA -c \"$1\""; }
if [ -z "$(as_postgres "SELECT 1 FROM pg_roles WHERE rolname = 'evcharges'")" ]; then
  as_postgres "CREATE ROLE evcharges LOGIN CREATEDB PASSWORD 'evcharges'"
fi
if [ -z "$(as_postgres "SELECT 1 FROM pg_database WHERE datname = 'evcharges'")" ]; then
  as_postgres "CREATE DATABASE evcharges OWNER evcharges"
fi

(cd backend && uv sync --locked) >&2
(cd frontend && npm ci --no-audit --no-fund) >&2
