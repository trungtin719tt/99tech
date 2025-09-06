# Variables (override with: make target VAR=value)
PORT ?= 3000
DB_HOST ?= localhost
DB_PORT ?= 5432
DB_USER ?= postgres
DB_PASSWORD ?= postgres
DB_NAME ?= appdb
NODE_ENV ?= development

PSQL_URI := postgres://$(DB_USER):$(DB_PASSWORD)@$(DB_HOST):$(DB_PORT)/$(DB_NAME)

.PHONY: help install install-ci build dev start sql-init health compose-up compose-down clean

help:
	@echo "Common targets:"
	@echo "  make install     - Install Node dependencies"
	@echo "  make build       - Compile TypeScript to dist/"
	@echo "  make dev         - Run with ts-node-dev (hot reload)"
	@echo "  make start       - Run compiled app (build first)"
	@echo "  make sql-init    - Apply db/init/001_init.sql to $(PSQL_URI)"
	@echo "  make health      - Hit GET /health on :$(PORT)"
	@echo "  make compose-up  - Build and run app + Postgres via docker-compose"
	@echo "  make compose-down- Stop and remove compose stack"

install:
	npm install

install-ci:
	npm ci

build:
	npm run build

dev:
	PORT=$(PORT) DB_HOST=$(DB_HOST) DB_PORT=$(DB_PORT) DB_USER=$(DB_USER) DB_PASSWORD=$(DB_PASSWORD) DB_NAME=$(DB_NAME) npx --yes tsx watch src/index.ts

start: build
	NODE_ENV=production PORT=$(PORT) DB_HOST=$(DB_HOST) DB_PORT=$(DB_PORT) DB_USER=$(DB_USER) DB_PASSWORD=$(DB_PASSWORD) DB_NAME=$(DB_NAME) node dist/server.js

sql-init:
	psql "$(PSQL_URI)" -f db/init/001_init.sql

health:
	curl -sf http://localhost:$(PORT)/health | cat

compose-up:
	docker compose up --build

compose-down:
	docker compose down -v

clean:
	rm -rf dist node_modules

