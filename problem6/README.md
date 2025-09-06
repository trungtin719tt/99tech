## Leaderboard Module Specification

### Overview
Build a backend for a real-time leaderboard showing the top 10 users by score. 
Users perform an abstract "action"; upon valid completion, their score increases. The system must provide low-latency updates to clients while preventing unauthorized score manipulation.

### Goals
- Provide secure score updates.
- Serve the top 10 leaderboard with fast reads and low latency.
- Ensure durability and recoverability of score data.

### Non-Goals
- Defining or verifying the business logic of the "action" itself (abstracted).
- Push real-time updates to connected clients.

### High-Level Architecture
- API Service (Node.js/TypeScript; Fastify or Express) exposes REST for writes/reads and WebSocket/SSE for real-time.
- Redis used for:
  - Sorted set leaderboard (`ZINCRBY` for updates, `ZREVRANGE` for reads).
  - Pub/Sub channel to broadcast score changes and leaderboard deltas.
  - Action token cache for short-lived tokens.
- PostgreSQL (can be other alternative choices) stores an append-only `score_events` log, `user_scores` and `action_sessions`.
- A background worker processes durable events to keep Redis in sync and republish updates if needed.

### Data Model
- `users` (external identity provider or local): `id`, `display_name`.
- `action_sessions`: `id`, `user_id`, `action_type`, `status` (started|completed|expired), `started_at`, `expires_at`.
- `score_events`: `id`, `user_id`, `delta`, `source`, `action_session_id`, `created_at`, `idempotency_key` (unique).
- `user_scores`: `user_id` (PK), `score` (bigint), `updated_at`.

Notes:
- `idempotency_key` prevents duplicate increments from retries.
- `delta` is typically positive, but the design supports negative adjustments.

### APIs

#### Authentication and Authorization
- All endpoints require Authorization bearer tokens (JWT access tokens) with `scores:write` (write) and/or `scores:read` (read) scopes.
- For web/mobile clients, tokens are obtained via the normal login. For server-to-server producers (if applicable), use OAuth2 client credentials or signed HMAC requests.

#### Idempotency
- All write endpoints accept `Idempotency-Key` header. The server stores the first successful response keyed by this value for 24h and returns the same response on retries.

#### Rate Limiting
- Per-user and per-IP rate limiting on write endpoints (e.g., token bucket 10 req/s burst 50).

#### POST /v1/actions/start
- **Purpose**: Start a new action session and receive an action token for score increment.
- **Auth**: Bearer JWT with `scores:write` scope.
- **Body**:
  ```json
  {
    "userId": "string",
    "actionType": "quiz|game|challenge",
    "metadata": { "client": "web|ios|android", "difficulty": "easy|medium|hard" }
  }
  ```
- **Behavior**:
  - Validate user authorization and check for existing active action session.
  - Create action session with 5-minute expiration.
  - Generate short-lived action token (2 minutes) with claims: `sub` (userId), `actionSessionId`, `actionType`, `exp`.
  - Store action token in Redis with TTL.
  - Return action token and session info.
- **Response**:
  ```json
  {
    "actionSessionId": "uuid",
    "actionToken": "jwt_token",
    "expiresAt": "2024-01-01T12:05:00Z",
    "actionType": "quiz"
  }
  ```

#### POST /v1/scores/increment
- **Purpose**: Increase a user's score after a valid action completion.
- **Auth**: Bearer JWT with `scores:write` and subject matching the `userId` unless privileged service token.
- **Body**:
  ```json
  {
    "userId": "string",
    "delta": 1,
    "actionToken": "string (required, short-lived proof from action start)",
    "metadata": { "actionType": "string", "client": "web|ios|android" }
  }
  ```
- **Behavior**:
  - Validate token scope and subject.
  - Validate `delta` (1..100; configurable).
  - Verify `actionToken` (signature, expiration,...).
  - Validate action session exists and is in "started" status.
  - Persist durable event in `score_events` with `Idempotency-Key`.
  - Upsert `user_scores` with `score = score + delta` in a transaction.
  - Mark action session as completed.
  - Update Redis ZSET (`ZINCRBY leaderboard:global delta userId`).
  - Publish update on Redis Pub/Sub `leaderboard:updates` with the new user score and a top-10 delta snapshot.
  - Return the updated user score and current top 10.
- **Response**:
  ```json
  {
    "userId": "string",
    "score": 1234,
    "leaderboardTop": [ { "userId": "u1", "score": 222 }, ... up to 10 ]
  }
  ```

#### GET /v1/leaderboard/top?limit=10
- **Purpose**: Read top N users by score (default 10, max 100).
- **Auth**: Bearer JWT with `scores:read`.
- **Behavior**: Query Redis ZSET `ZREVRANGE` with `WITHSCORES`. Fallback to DB if cache empty.
- **Response**:
  ```json
  {
    "top": [ { "userId": "u1", "score": 222 }, ... ],
    "lastUpdatedAt": "ISO-8601"
  }
  ```

#### GET /v1/realtime/leaderboard (WebSocket) or /v1/stream/leaderboard (SSE)
- **Purpose**: Subscribe to real-time leaderboard updates.
- **Auth**: Bearer JWT with `scores:read`.
- **Behavior**: On connect, send snapshot of top 10. Then stream incremental updates when scores change.
- **Message example**:
  ```json
  {
    "type": "leaderboard_delta",
    "changedUser": { "userId": "u42", "score": 513 },
    "top": [ ... 10 items ... ]
  }
  ```

### Security and Anti-Abuse
- **Server-authoritative scoring**: Only the backend increments scores after verifying authorization and action token.
- **Action Token Validation**: 
  - Short-lived JWT.
  - Client calls `POST /v1/actions/start` to receive action token.
  - On action completion, client calls `POST /v1/scores/increment` with action token.
  - Server validates token signature, expiration.
- **Action Session Management**: One active action per user, with session timeout.
- **Idempotency**: Require `Idempotency-Key` to prevent double execution and allow retry request.
- **Rate limiting**: Per-user and per-IP. Add anomaly detection for unusual bursts; trigger manual review or temporary throttling.
- **Bounds checking**: Max delta per request/day. Optional total score caps.
- **Audit trail**: Store `score_events` for forensic analysis.

### Real-Time Update Strategy
- On successful increment:
  - Update Redis ZSET.
  - Compute new top 10 (cheap for ZSET).
  - Publish an update message on Redis Pub/Sub.
- WebSocket/SSE gateway subscribes to the channel and broadcasts to connected clients.
- New subscribers receive an initial snapshot from Redis.

### Failure Handling and Recovery
- If Redis unavailable: Accept writes to DB, enqueue a recovery task; return last known leaderboard. Optionally degrade with 503 for writes if policy requires.
- If DB unavailable: Fail writes (500) to preserve durability guarantees; do not update Redis alone.
- On restart/cold start: Rebuild Redis ZSET by scanning `user_scores` or replaying `score_events`.
- Exactly-once effect per idempotency key; retried writes are safe.

### Observability
- Metrics: QPS per endpoint, p95 latency, Redis/DB latency, pub/sub lag, connected clients, broadcast fan-out time.
- Logs: Structured JSON with correlation IDs; include `idempotencyKey`, `userId`, and `actionType` (PII-safe).
- Tracing: Distributed traces across API, worker, Redis, and DB.

### Sequence Diagram
```mermaid
sequenceDiagram
  participant C as Client
  participant API as API Service
  participant DB as PostgreSQL
  participant R as Redis (ZSET + Pub/Sub)
  participant GW as Realtime Gateway (WS/SSE)

  C->>API: POST /v1/actions/start (userId, actionType)
  API->>API: Create action session, generate token
  API->>R: Store action token with TTL
  API-->>C: 200 OK {actionToken, expiresAt}

  Note over C: User performs action

  C->>API: POST /v1/scores/increment (delta, actionToken, Idempotency-Key)
  API->>API: Validate JWT scope, actionToken, rate limit, idempotency
  API->>DB: Insert score_event, upsert user_scores (txn)
  DB-->>API: OK (new score)
  API->>R: ZINCRBY leaderboard:global delta userId
  API->>R: PUBLISH leaderboard:updates {changedUser, top10}
  R-->>GW: Pub/Sub message
  GW-->>C: broadcast leaderboard_delta {changedUser, top10}
  API-->>C: 200 OK {score, top10}
```

### Implementation Notes
- Use Redis client with auto-reconnect and health checks; isolate Pub/Sub connection from command connection.
- Wrap DB writes in transactions; enforce unique constraint on (`idempotency_key`).
- Cache-busting strategy: Only recompute top 10 on changes; avoid polling.
- Use ISO time and monotonic IDs for ordering in `score_events`.
- Configurability via environment variables: rate limits, delta bounds, Redis keys, Pub/Sub channels.

### Test Plan
- Unit tests: token validation, idempotency, bounds, rate limits.
- Integration tests: write → Redis updated → Pub/Sub broadcast → WS client receives.
- Chaos tests: kill Redis/DB and verify failure behavior and recovery.
- Load tests: 95th percentile under target latency (e.g., <50ms per increment at 1k rps with Redis hot).

### Future Improvements
- Asynchronous processing using worker for action completion if we have to deal with high QPS
  - Record action completion event into message queue (kafka, rabbitmq,...)
  - Process updating score to DB and Redis by workers (subscribing to queue) - this allow horizontal scale and safe processing to DB 
- Separate actions service and scores service, user interact with action service then the score is increment by server - server request. Validation using HMAC signed request.
- Background worker to ensure: Data consistency, fault recovery and realtime sync.
- Partitioned leaderboards (by region, season) with separate Redis keys.
- Periodic snapshots of Redis ZSET into DB for fast cold start.
- Signed leaderboard snapshots for tamper-evident clients.
- Add user profile service to enrich top 10 with names/avatars via batched lookups.