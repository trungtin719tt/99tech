## Problem 5 – Express + TypeScript CRUD with Postgres

### Requirements implemented
- CRUD endpoints for `resources` with basic filters
- PostgreSQL persistence using `pg`
- Dockerfile for the service
- docker-compose with Postgres and DB initialization via SQL

### Endpoints
- `GET /health` – health check
- `POST /resources` – body: `{ name: string, description?: string }`
- `GET /resources?name=abc&created_from=2024-01-01&created_to=2024-12-31`
- `GET /resources/:id`
- `PUT /resources/:id` – body: `{ name?: string, description?: string }`
- `DELETE /resources/:id`

### Local development (optional)
```bash
cd problem5
npm install
npm run dev
```

Environment variables for local dev (optional `.env`):
```
PORT=3000
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=postgres
DB_NAME=appdb
```

### Run with Docker Compose
```bash
cd problem5
docker compose up --build
```

This starts:
- `db` (Postgres 16) – initialized by `db/init/001_init.sql`
- `app` (Node 20) – builds TypeScript and runs on port 3000

### Quick test
```bash
curl http://localhost:3000/health
curl -X POST http://localhost:3000/resources \
  -H 'Content-Type: application/json' \
  -d '{"name":"Sample","description":"Demo"}'
curl "http://localhost:3000/resources?name=Sam"
```


