.PHONY: help setup build dev run test clean

help:
	@echo "Available commands:"
	@echo "  make setup   - Install dependencies"
	@echo "  make build   - Compile TypeScript"
	@echo "  make dev     - Run with ts-node"
	@echo "  make run     - Run compiled JS"
	@echo "  make test    - Run tests"
	@echo "  make clean   - Remove dist and node_modules"

setup:
	@npm install

build:
	@npm run build

dev:
	@npm run dev

run: build
	@npm start

test:
	@npm run test

clean:
	@npm run clean
	@rm -rf node_modules
	@rm -f package-lock.json