# Longevita Backend Starter

NestJS + TypeScript + PostgreSQL + Prisma starter for the existing React/Vite frontend.

## Requirements

- Node.js LTS
- PostgreSQL running locally or a managed PostgreSQL database
- npm

## Setup

1. Create a `.env` file in the project root.
2. Update `DATABASE_URL` with your PostgreSQL username, password, host, port, and database name.
3. Replace `JWT_SECRET` with a strong random secret. Never commit `.env`.
4. Install dependencies:

   ```bash
   npm install
   ```

5. Create the database `longevita` in PostgreSQL (or change the database name in `DATABASE_URL`).
6. Generate Prisma Client and run the initial migration:

   ```bash
   npx prisma generate
   npx prisma migrate dev --name init
   ```

7. Start the API:

   ```bash
   npm run start:dev
   ```

## URLs

- Health check: `http://localhost:4000/api/v1/health`
- Swagger: `http://localhost:4000/api/docs`

## Initial endpoints

- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/forgot-password`
- `POST /api/v1/auth/reset-password`
- `POST /api/v1/auth/verify-email`
- `POST /api/v1/auth/resend-verification`
- `GET /api/v1/auth/me` (send `Authorization: Bearer <accessToken>`)

## Example registration body

```json
{
  "fullName": "Priya Sharma",
  "email": "priya@example.com",
  "password": "Use-a-strong-password-123"
}
```

## Frontend integration

Keep the frontend in its existing folder. Use `http://localhost:4000/api/v1` as the API base URL during local development. For Vite, add `VITE_API_BASE_URL=http://localhost:4000/api/v1` to the frontend `.env` file.

Example:

```js
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

const response = await fetch(`${API_BASE_URL}/auth/login`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email, password }),
});
const result = await response.json();
if (!response.ok) throw new Error(result.message || 'Login failed');
```

Store tokens carefully. For production, prefer short-lived access tokens and a properly implemented refresh-token/session design; avoid persistent browser storage for sensitive authentication tokens where possible. Registration sends a welcome email with a verification link. Complete verification with `POST /api/v1/auth/verify-email`. MFA is not implemented yet.

## Email

Account emails (welcome, email verification, and password reset) go through SMTP. Set these variables for SendGrid, Amazon SES, Resend SMTP, or any other SMTP server:

| Variable | Local default | Purpose |
| --- | --- | --- |
| `MAIL_HOST` | empty | SMTP host. Empty in development logs the email instead of sending it |
| `MAIL_PORT` | `587` | SMTP port. Port `465` turns on TLS unless `MAIL_SECURE` is set |
| `MAIL_SECURE` | `false` | `true` for implicit TLS |
| `MAIL_USER` | empty | SMTP username |
| `MAIL_PASSWORD` | empty | SMTP password or provider API key |
| `MAIL_FROM` | `Longevita <no-reply@localhost>` | From address |
| `FRONTEND_URL` | `http://localhost:3000` | Base URL used in email links |

`NODE_ENV=production` requires `MAIL_HOST`. The API will not start in production without it. Password reset responses include `devResetToken` only when `NODE_ENV` is `development` or `test`. Production responses never include reset or verification tokens.

Registration always creates a `MEMBER`; never accept a role from the public registration request. Create staff/admin accounts through a separately authorized administrative workflow.

## Rate limiting

Every API route has a baseline limit. These authentication routes use a stricter limit: `POST /api/v1/auth/login`, `POST /api/v1/auth/register`, `POST /api/v1/auth/forgot-password`, `POST /api/v1/auth/reset-password`, `POST /api/v1/auth/refresh`, `POST /api/v1/auth/verify-email`, and `POST /api/v1/auth/resend-verification`.

| Variable | Default | Purpose |
| --- | --- | --- |
| `THROTTLE_TTL_MS` | `60000` | Baseline window in milliseconds |
| `THROTTLE_LIMIT` | `100` | Maximum requests per client IP and route in that window |
| `AUTH_THROTTLE_TTL_MS` | `60000` | Window for the authentication routes above |
| `AUTH_THROTTLE_LIMIT` | `5` | Maximum requests per client IP for those routes. Kept below `THROTTLE_LIMIT` |

Missing or invalid values fall back to the defaults. A client that exceeds the limit receives HTTP 429:

```json
{
  "statusCode": 429,
  "message": "Too many requests. Please try again later.",
  "error": "Too Many Requests"
}
```

## Run the full stack with Docker Compose

Prerequisites: Docker Desktop (or Docker Engine with Compose).

1. Create a `.env` file in the project root.
2. Set `JWT_SECRET` to a strong random secret in `.env`.
3. Set `POSTGRES_PASSWORD` in `.env` to a development database password. The Compose file uses this for PostgreSQL and the API connection.
4. For Docker Compose, the API uses hostname `db` inside the Docker network; do not use `localhost` in the Compose database URL.
5. Start the containers:

   ```bash
   docker compose up --build
   ```

Compose starts PostgreSQL, waits for its health check, runs the initial Prisma development migration, and starts the NestJS API.

URLs:
- API health check: http://localhost:4000/api/v1/health
- Swagger: http://localhost:4000/api/docs
- PostgreSQL from your host: localhost:5432

To stop containers:

```bash
docker compose down
```

To stop and also delete the local database volume (destructive; removes stored database data):

```bash
docker compose down -v
```

Do not use the development Compose command or default development password in production. For production, use managed secrets, a non-root runtime image, controlled `prisma migrate deploy` releases, hardened networking, and a managed PostgreSQL service or appropriately secured database container.
