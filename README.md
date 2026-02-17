# TaskFlow — Full-Stack JWT Task Management App

> A production-ready full-stack application featuring JWT authentication, CRUD task management, and a polished dark-theme UI.

![Tech Stack](https://img.shields.io/badge/Stack-React%20%2B%20Node.js%20%2B%20MongoDB-a3f700?style=flat-square)
![Auth](https://img.shields.io/badge/Auth-JWT%20%2B%20Refresh%20Tokens-4f4f84?style=flat-square)

---

## Project Structure

```
fullstack-app/
├── backend/
│   ├── src/
│   │   ├── config/         # Database connection
│   │   ├── controllers/    # Route handlers (auth, user, task)
│   │   ├── middleware/     # Auth guard, error handler, validator
│   │   ├── models/         # Mongoose schemas (User, Task)
│   │   ├── routes/         # Express route definitions
│   │   ├── utils/          # JWT helpers, response formatters
│   │   └── server.js       # Express app entry point
│   ├── .env.example
│   └── package.json
│
└── frontend/
    ├── src/
    │   ├── context/        # AuthContext (global auth state)
    │   ├── pages/          # LoginPage, RegisterPage, DashboardPage, ProfilePage
    │   ├── services/       # Axios API client with interceptors
    │   └── main.jsx        # React entry point
    ├── tailwind.config.js
    └── package.json
```

---

## Quick Start

### Prerequisites

- Node.js ≥ 18
- MongoDB running locally or a MongoDB Atlas URI

### 1. Clone & Install

```bash
git clone https://github.com/your-username/taskflow.git
cd taskflow

# Backend
cd backend
cp .env.example .env   # Edit with your values
npm install

# Frontend
cd ../frontend
npm install
```

### 2. Configure Environment (`backend/.env`)

```env
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb://localhost:27017/taskflow
JWT_SECRET=your_secret_min_32_chars_change_in_prod
JWT_EXPIRES_IN=7d
JWT_REFRESH_SECRET=your_refresh_secret_change_in_prod
JWT_REFRESH_EXPIRES_IN=30d
FRONTEND_URL=http://localhost:3000
```

### 3. Run

```bash
# Terminal 1: Backend
cd backend && npm run dev

# Terminal 2: Frontend
cd frontend && npm run dev
```

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:5000/api
- **Health check**: http://localhost:5000/health

---

## Authentication Flow

```
Register/Login → { accessToken (7d), refreshToken (30d) }
     ↓
Requests: Authorization: Bearer <accessToken>
     ↓
Token expires → Auto-refresh via /api/auth/refresh
     ↓
Logout → Refresh token revoked in DB
```

**Security features:**

- Passwords hashed with bcrypt (cost factor 12)
- Access tokens: short-lived JWT (7 days)
- Refresh tokens: long-lived, stored in DB for revocation
- Automatic token refresh with request queuing
- Rate limiting: 100 req/15min (global), 20 req/15min (auth routes)
- Helmet.js for security headers
- CORS whitelist

---

## API Reference

Base URL: `http://localhost:5000/api`

### Auth

| Method | Endpoint           | Auth                  | Description |
| ------ | ------------------ | --------------------- | ----------- |
| POST   | `/auth/register`   | Register new user     |
| POST   | `/auth/login`      | Login & get tokens    |
| POST   | `/auth/refresh`    | Refresh access token  |
| POST   | `/auth/logout`     | Logout (revoke token) |
| POST   | `/auth/logout-all` | Logout all devices    |

**Register** `POST /auth/register`

```json
// Request
{ "name": "Alex Johnson", "email": "alex@example.com", "password": "Secure1234" }

// Response 201
{
  "success": true,
  "data": {
    "user": { "_id": "...", "name": "Alex Johnson", "email": "alex@example.com", ... },
    "accessToken": "eyJhbGc...",
    "refreshToken": "eyJhbGc..."
  }
}
```

**Login** `POST /auth/login`

```json
// Request
{ "email": "alex@example.com", "password": "Secure1234" }

// Response 200 - same structure as register
```

**Refresh** `POST /auth/refresh`

```json
// Request
{ "refreshToken": "eyJhbGc..." }

// Response 200
{ "success": true, "data": { "accessToken": "eyJhbGc...", "expiresIn": "7d" } }
```

---

### Users

| Method | Endpoint             | Description            |
| ------ | -------------------- | ---------------------- |
| GET    | `/users/me`          | Get profile + stats    |
| PATCH  | `/users/me`          | Update name/bio/avatar |
| PATCH  | `/users/me/password` | Change password        |
| DELETE | `/users/me`          | Deactivate account     |

All require `Authorization: Bearer <token>`

**Get Profile** `GET /users/me`

```json
{
  "success": true,
  "data": {
    "user": {
      "_id": "...",
      "name": "Alex",
      "email": "...",
      "bio": "",
      "role": "user"
    },
    "stats": {
      "totalTasks": 12,
      "todo": 3,
      "inProgress": 4,
      "done": 5,
      "completionRate": 41
    }
  }
}
```

---

### Tasks

| Method | Endpoint       | Description                         |
| ------ | -------------- | ----------------------------------- |
| GET    | `/tasks`       | List tasks (search/filter/paginate) |
| POST   | `/tasks`       | Create task                         |
| GET    | `/tasks/stats` | Get task statistics                 |
| GET    | `/tasks/:id`   | Get single task                     |
| PUT    | `/tasks/:id`   | Update task                         |
| DELETE | `/tasks/:id`   | Delete task                         |
| DELETE | `/tasks`       | Bulk delete tasks                   |

**List Tasks** `GET /tasks`

Query params:
| Param | Type | Example | Description |
|-------|------|---------|-------------|
| `search` | string | `fix bug` | Full-text search |
| `status` | string | `todo` | Filter by status |
| `priority` | string | `high` | Filter by priority |
| `sortBy` | string | `dueDate` | Sort field |
| `sortOrder` | string | `asc` | `asc` or `desc` |
| `page` | number | `2` | Page number |
| `limit` | number | `20` | Items per page (max 100) |

**Create Task** `POST /tasks`

```json
{
  "title": "Fix auth bug",
  "description": "JWT token not refreshing properly",
  "status": "in_progress",
  "priority": "high",
  "tags": ["backend", "bug"],
  "dueDate": "2026-03-01"
}
```

**Task Object**

```json
{
  "_id": "65a1b2c3d4e5f6g7h8i9j0k1",
  "title": "Fix auth bug",
  "description": "JWT token not refreshing properly",
  "status": "in_progress", // todo | in_progress | review | done
  "priority": "high", // low | medium | high | urgent
  "tags": ["backend", "bug"],
  "dueDate": "2026-03-01T00:00:00.000Z",
  "completedAt": null,
  "user": "65a1b2c3...",
  "createdAt": "2026-01-15T10:00:00.000Z",
  "updatedAt": "2026-01-16T09:30:00.000Z"
}
```

---

### Standard Response Envelope

All API responses follow this format:

```json
// Success
{
  "success": true,
  "message": "...",
  "data": { ... },
  "timestamp": "2026-01-15T10:00:00.000Z"
}

// Error
{
  "success": false,
  "message": "...",
  "errors": [{ "field": "email", "message": "Invalid email format" }],
  "timestamp": "..."
}

// Paginated
{
  "success": true,
  "data": [...],
  "pagination": {
    "page": 1, "limit": 20, "total": 45,
    "totalPages": 3, "hasNextPage": true, "hasPrevPage": false
  }
}
```

---

## Architecture & Design Patterns

### Backend

- **MVC Architecture**: Routes → Controllers → Models
- **Middleware chain**: `rate-limit → cors → auth → validate → controller → error handler`
- **Response normalization**: All responses use shared helpers (`sendSuccess`, `sendError`, etc.)
- **Database indexing**: Compound indexes on `(user, status)`, `(user, createdAt)`, text index for search

### Frontend

- **Context + Reducer pattern** for auth state
- **Axios interceptors** for automatic token refresh with request queuing
- **Component colocation**: Modals and sub-components near their parent pages
- **Optimistic UI**: Status toggle updates locally before confirming with server

---

## Scaling to Production

### 1. Horizontal Scaling (Multiple API Servers)

```bash
# Current: JWT is stateless → scales naturally
# Issue: In-memory rate limiting won't work across instances
# Fix: Use Redis for rate limiting and session state

npm install ioredis rate-limit-redis
```

```javascript
// server.js
const RedisStore = require("rate-limit-redis");
const redis = require("./config/redis");

const limiter = rateLimit({
  store: new RedisStore({ client: redis }),
  windowMs: 15 * 60 * 1000,
  max: 100,
});
```

### 2. Database Scaling

```
Current → MongoDB single instance
Phase 1 → MongoDB Atlas (managed, auto-scaling)
Phase 2 → Read replicas for GET-heavy workloads
Phase 3 → Sharding by userId for massive scale
```

### 3. Caching Strategy

```javascript
// Cache task stats (heavy aggregation queries)
const getStats = async (userId) => {
  const cacheKey = `stats:${userId}`;
  const cached = await redis.get(cacheKey);
  if (cached) return JSON.parse(cached);

  const stats = await Task.aggregate([...]);
  await redis.setex(cacheKey, 300, JSON.stringify(stats)); // 5min TTL
  return stats;
};

// Invalidate on task mutations
await redis.del(`stats:${userId}`);
```

### 4. Frontend Performance

```javascript
// Code splitting (already configured in vite.config.js)
// Lazy load dashboard chunks
const DashboardPage = lazy(() => import("./pages/DashboardPage"));

// React Query for server state management
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

const { data: tasks } = useQuery({
  queryKey: ["tasks", filters],
  queryFn: () => tasksAPI.getAll(filters),
  staleTime: 30_000,
  gcTime: 5 * 60 * 1000,
});
```

### 5. Production Deployment Architecture

```
Client (Vercel/Netlify)
       ↓ HTTPS
CDN + Load Balancer (AWS ALB / Nginx)
       ↓
API Cluster (3+ Node.js instances on ECS/Railway)
       ↓             ↓
MongoDB Atlas    Redis (rate limit + cache)
  (M10+)         (ElastiCache)
```

### 6. Environment Secrets

```bash
# Use AWS Secrets Manager / Vault / Railway Secrets
# Never hardcode in .env for production
# Rotate JWT_SECRET periodically (with overlap window)
```

### 7. Observability

```javascript
// Add structured logging
const pino = require("pino");
const logger = pino({ level: process.env.LOG_LEVEL || "info" });

// Add request tracing
app.use((req, res, next) => {
  req.id = crypto.randomUUID();
  logger.info({ reqId: req.id, method: req.method, path: req.path });
  next();
});

// Add metrics (Prometheus + Grafana)
const promClient = require("prom-client");
```

---

## Testing

```bash
# Backend
cd backend
npm test              # Run all tests
npm test -- --watch   # Watch mode

# Example test structure
/backend/src/__tests__/
├── auth.test.js      # Register, login, refresh, logout
├── tasks.test.js     # Full CRUD operations
└── middleware.test.js # Auth guard tests
```

---

## Code Quality

- **ESLint** configured for React + Node.js
- **Consistent error handling** via global error middleware
- **Input validation** on both client (inline) and server (express-validator)
- **Environment-aware logging** (verbose dev, structured prod)
- **JSDoc comments** on all public functions and routes

---

## Key Dependencies

| Package              | Purpose                            |
| -------------------- | ---------------------------------- |
| `express`            | HTTP server framework              |
| `mongoose`           | MongoDB ODM with schema validation |
| `jsonwebtoken`       | JWT signing and verification       |
| `bcryptjs`           | Password hashing (cost factor 12)  |
| `express-validator`  | Request input validation           |
| `helmet`             | Security HTTP headers              |
| `cors`               | Cross-origin resource sharing      |
| `express-rate-limit` | Request rate limiting              |
| `react-router-dom`   | Client-side routing                |
| `axios`              | HTTP client with interceptors      |
| `react-hot-toast`    | Toast notifications                |
| `date-fns`           | Date formatting utilities          |
| `tailwindcss`        | Utility-first CSS                  |

---

_Built with Node.js 18 + Express 4 + MongoDB + React 18 + Vite + TailwindCSS_
