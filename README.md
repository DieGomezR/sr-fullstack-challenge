# Logistics Notification Hub

Full-stack implementation of the senior logistics challenge. The project provides:

- A public Next.js application with App Router
- A separate Bun notification hub with native WebSocket support
- SQLite persistence for notification history
- A real-time dashboard with channel filtering and live updates
- Docker Compose orchestration for the full stack

## Stack

### Backend

- Runtime: Bun
- API framework: Next.js App Router
- WebSocket server: Bun native WebSocket
- Database: SQLite

### Frontend

- Next.js
- Tailwind CSS
- shadcn/ui

### Infrastructure

- Docker
- Docker Compose

## Features

- `POST /api/notifications` to create notifications
- `GET /api/notifications` with filtering by channel, priority, date range, limit, and offset
- `GET /api/channels` with channel totals
- WebSocket subscriptions by channel
- Broadcast on notification creation
- Hub healthcheck at `GET /health`
- Real-time dashboard with connection status, filters, and live feed

## Project Structure

- `src/app/api/*`: public API routes in Next.js
- `src/components/notification-dashboard.tsx`: dashboard container and orchestration
- `src/components/dashboard/*`: modular dashboard panels and presentation helpers
- `src/lib/contracts.ts`: shared schemas and types
- `services/notification-hub/index.ts`: Bun hub, SQLite access, and WebSocket publishing
- `docker-compose.yml`: app + hub orchestration

## Run Locally

### Option 1: Docker Compose

```bash
docker compose up --build
```

Services:

- App and public API: [http://localhost:3000](http://localhost:3000)
- Hub and healthcheck: [http://localhost:4001](http://localhost:4001)
- WebSocket endpoint: `ws://localhost:4001/ws`

### Option 2: Local development

Requirements:

- Bun

Install dependencies:

```bash
bun install
```

Run the Next.js app:

```bash
bun run dev
```

Run the Bun notification hub in a separate terminal:

```bash
bun run hub
```

Optional environment variables:

```bash
NOTIFICATION_SERVICE_URL=http://localhost:4001
NEXT_PUBLIC_WS_URL=ws://localhost:4001/ws
HUB_HOST=0.0.0.0
HUB_PORT=4001
SQLITE_PATH=./data/notifications.sqlite
```

## API Examples

Create a notification:

```bash
curl -X POST http://localhost:3000/api/notifications \
  -H "Content-Type: application/json" \
  -d "{\"channel\":\"warehouse-east\",\"title\":\"Delay detected\",\"message\":\"Truck 28 is 18 minutes behind schedule.\",\"priority\":\"high\"}"
```

List notifications:

```bash
curl "http://localhost:3000/api/notifications?channel=warehouse-east&priority=high&limit=20&offset=0"
```

List channels:

```bash
curl "http://localhost:3000/api/channels"
```

## Architecture and Decisions

### 1. Next.js as the public edge

The challenge requires Next.js App Router for the API, so the public routes live in `src/app/api/*`. These routes:

- validate request bodies and query params with Zod
- return a consistent `success/data/meta/error` shape
- proxy requests to the internal Bun service

### 2. Bun notification hub as the operational core

The Bun service owns:

- SQLite persistence
- notification querying
- WebSocket subscription management
- publishing newly created notifications
- health checks

This keeps database writes and WebSocket fanout in one place, which simplifies the flow for a challenge-sized project.

### 3. SQLite schema and indexes

The `notifications` table stores:

- `channel`
- `title`
- `message`
- `priority`
- `created_at`

Indexes included:

- `(channel, created_at DESC)`
- `(priority, created_at DESC)`
- `(channel, priority, created_at DESC)`
- `(created_at DESC)`

These align with the filtering patterns supported by the API.

### 4. Frontend design

The dashboard was rebuilt with modular panels and shadcn/ui primitives. The visual direction is inspired by HextaUI blocks such as:

- `team-dashboard`
- `task-filters`
- `task-progress`
- `task-board`

The current structure separates orchestration, panel layout, and presentational helpers to keep the codebase reviewable.

## Quality Improvements

- Security headers in Next.js: CSP, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, and `Permissions-Policy`
- `robots` set to `noindex` for an internal tool
- Accessible labels, `aria-live` regions, skip link, and keyboard-safe controls
- Reduced unnecessary client work by merging created notifications locally instead of forcing a full refresh
- Reconnection handling with exponential backoff for the WebSocket client

## Trade-offs

- I kept SQLite inside the Bun hub instead of splitting data access across services. This reduces complexity and avoids duplicated write logic.
- The public Next.js API is intentionally thin. In a larger system I would consider auth, rate limiting, and shared observability around the edge layer.
- For a 3-hour challenge I prioritized a simple internal HTTP bridge between Next.js and Bun rather than adding Redis or an event bus.
- Automated end-to-end tests are not included. With more time, they would be the next priority after delivery.

## What I Would Improve With More Time

- Add authentication and role-based access for internal users
- Add automated integration and E2E tests
- Add observability around WebSocket connections and broadcast failures
- Add a queue or pub/sub layer for horizontal scaling
- Expose richer analytics per warehouse/channel

## AI Usage

Codex/ChatGPT was used to assist with scaffolding, implementation, refactoring, documentation, and technical review. The final solution was reviewed and adjusted during development, and only code that was understood and validated was kept.
