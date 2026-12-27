# Secure Auth + Dashboard API Schema

This project uses a React frontend and an Express backend with Google OAuth, cookie-backed sessions, Firebase persistence, and a local mock fallback for development helpers.

## Uptime monitoring

The authenticated dashboard can monitor up to 10 public HTTP/HTTPS URLs per account. Checks run every 5 or 15 minutes, record response time and SSL certificate validity, and keep the latest check history in Firestore. A site is marked down and an alert is sent after three consecutive failed checks; a recovery message is sent when it comes back up.

Run the API and monitor worker as separate backend processes. For local development:

```bash
cd backend
npm run dev
# In a second terminal:
npm run worker:dev
```

Both local processes need the backend's Firebase configuration. The current GitHub Actions schedule is retained as a temporary fallback, but its scheduled events are best-effort and have produced multi-hour gaps. The intended production scheduler is a Cloudflare Workers Cron Trigger calling a protected Vercel endpoint. Keep the GitHub fallback until the Cloudflare trigger is deployed and verified.

### Activate the Cloudflare scheduled worker

The Cloudflare Workers Free plan allows Cron Triggers and up to 100,000 requests per day. The scheduler polls Vercel every minute (1,440 requests per day) and does not require an always-on computer. This is within Cloudflare Free and Vercel Hobby's included invocation quotas, but neither service provides a strict timing SLA. Polling every minute does not change each monitor's configured 5- or 15-minute check interval.

Do not lower the actual monitor interval to one minute while using Firestore's free quota. Each successful check currently performs three Firestore writes (claiming the monitor, updating its status, and recording history). Ten monitors checked every minute would use approximately 43,200 writes per day, exceeding Firestore's 20,000-write free quota. Ten monitors at five-minute intervals use approximately 8,640 writes per day, before other application writes.

1. Create or use a Cloudflare account on the Free plan.
2. Generate a private random secret, for example with `openssl rand -hex 32`. Do not commit it or send it in chat.
3. In the Vercel backend project's **Production** environment variables, set `UPTIME_WORKER_SECRET` to that secret and redeploy the backend.
4. From the repository, deploy the Worker and set the same value as a Cloudflare secret:

   ```bash
   cd cloudflare/uptime-cron
   npx wrangler login
   npx wrangler secret put UPTIME_WORKER_SECRET
   npx wrangler deploy
   ```

   `wrangler secret put` prompts for the value. The Worker endpoint and five-minute Cron Trigger are configured in `wrangler.toml`.
5. In Cloudflare, confirm successful invocations and the `{"success":true}` response in Worker logs. Only after that, remove the `schedule` trigger from `.github/workflows/uptime-monitor.yml`; keep `workflow_dispatch` for manual testing.

The backend's `POST /api/internal/cloudflare-monitor-check` endpoint fails closed unless `UPTIME_WORKER_SECRET` is configured and the matching bearer token is supplied. The existing GitHub OIDC endpoint remains separate. Never put the secret in source control or GitHub Actions.

Users can change their alert recipient in the dashboard; it defaults to their Google sign-in email. To deliver alerts, configure `RESEND_API_KEY` and a verified `ALERT_FROM_EMAIL` address for Resend in the backend's Vercel environment. The dashboard indicates when delivery is not configured, and the worker retries unsent status alerts on later checks.

Only public IP addresses are accepted. Private, loopback, link-local, and reserved addresses are rejected both when adding a monitor and when following redirects during checks.

The authenticated monitor API provides `GET /api/monitors`, `POST /api/monitors` (`name`, `url`, and `intervalSeconds`), `GET /api/monitors/:id/history`, and `DELETE /api/monitors/:id`. Alert recipients are managed with `GET /api/notification-settings` and `PUT /api/notification-settings` (`alertEmail`). The dashboard displays the latest 20 checks per monitor.

For a built non-Vercel deployment, run `npm run build`, then use `npm start` for the API and `npm run worker` for the worker. Deploy both processes with the same Firebase project and email-alert environment variables.

## Application layers

- React components render the dashboard; hooks own query state, mutations, and derived monitor statistics.
- `lib/apiClient.ts` is the frontend HTTP boundary and applies a shared response/error contract.
- Express middleware is configured in `src/app.ts`; `src/routes/` groups endpoints by domain and delegates to controllers.
- Controllers validate HTTP input and map service results to HTTP responses.
- Services own authentication, monitor lifecycle, and alert policy.
- `src/repositories/` owns Firestore persistence; external email delivery is isolated in `alertDeliveryService.ts`.
- `src/worker.ts` runs continuous checks for local or self-hosted deployments; `src/routes/workerRoutes.ts` exposes protected scheduled-check endpoints for GitHub Actions OIDC and Cloudflare bearer-secret authentication.

## Security model

- Use Google OAuth Authorization Code flow with server-side state and PKCE validation; only verified Google email addresses are accepted.
- Exchange the authorization code on the backend.
- Set 15-minute access and 7-day refresh tokens in HttpOnly, SameSite cookies; production cookies also require HTTPS.
- Validate the JWT algorithm and required claims on every protected request.
- Rotate refresh tokens and persist revocations. If revocation state cannot be read or written, refresh/logout fails rather than treating the token as unrevoked.
- Check the browser `Origin` on state-changing API routes; non-browser clients may omit the header.
- Apply security headers, request-size limits, and endpoint-specific rate limits.
- Restrict monitor checks to public IP addresses, pin DNS results for each request, and validate every redirect before following it.
- Keep `UPTIME_WORKER_SECRET` only in Vercel and Cloudflare secret stores; use a random value of at least 32 characters.

## Endpoints

### 1) Start Google login

```http
GET /api/auth/google/login
```

Example:

```bash
curl -i http://localhost:3000/api/auth/google/login
```

### 2) Google OAuth callback

```http
GET /api/auth/google/callback?code=...&state=...
```

Example:

```bash
curl -i "http://localhost:3000/api/auth/google/callback?code=test-code&state=test-state"
```

Success response:

```http
302 Found
Location: http://localhost:5173/auth/callback
```

The backend sets HttpOnly session cookies before redirecting. The frontend then calls `GET /api/me` to hydrate the session.

### 3) Refresh access token

```http
POST /api/auth/refresh
```

Example:

```bash
curl -i -X POST http://localhost:3000/api/auth/refresh \
  --cookie "ai_refresh_token=refresh-token-here"
```

### 4) Logout

```http
POST /api/auth/logout
```

Example:

```bash
curl -i -X POST http://localhost:3000/api/auth/logout \
  --cookie "ai_access_token=access-token-here; ai_refresh_token=refresh-token-here"
```

### 5) Get current user

```http
GET /api/me
```

Example:

```bash
curl -i http://localhost:3000/api/me \
  -H "Authorization: Bearer access-token-here"
```

### 6) Get dashboard data

```http
GET /api/dashboard
```

Example:

```bash
curl -i http://localhost:3000/api/dashboard \
  --cookie "ai_access_token=access-token-here"
```

### 7) Get the public dashboard message

```http
GET /api/public/message
```

This endpoint is intentionally public because the login screen displays the latest submitted message. Do not send private or sensitive information through this endpoint.

### 8) Submit a dashboard message

```http
POST /api/dashboard/message
```

The request requires the authenticated access cookie and accepts a trimmed message between 1 and 500 characters.

## OpenAPI / Swagger schema

```yaml
openapi: 3.0.3
info:
  title: Secure Auth + Dashboard API
  version: 1.0.0
paths:
  /api/auth/google/login:
    get:
      summary: Start Google OAuth sign-in
      responses:
        '302':
          description: Redirect to Google OAuth
  /api/auth/google/callback:
    get:
      summary: Finish Google OAuth sign-in
      parameters:
        - in: query
          name: code
          schema:
            type: string
        - in: query
          name: state
          schema:
            type: string
      responses:
        '200':
          description: Authentication completed
  /api/auth/refresh:
    post:
      summary: Refresh access token
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              description: Refresh token is read from the HttpOnly cookie.
      responses:
        '200':
          description: New access token issued
  /api/auth/logout:
    post:
      summary: Logout user and revoke session
      responses:
        '204':
          description: Logged out
  /api/me:
    get:
      summary: Get current authenticated user
      security:
        - cookieAuth: []
      responses:
        '200':
          description: Current user profile
  /api/dashboard:
    get:
      summary: Get dashboard stats
      security:
        - cookieAuth: []
      responses:
        '200':
          description: Dashboard data
  /api/dashboard/message:
    post:
      summary: Submit a message from the dashboard
      security:
        - cookieAuth: []
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              properties:
                message:
                  type: string
      responses:
        '200':
          description: Message accepted
  /api/public/message:
    get:
      summary: Get the latest public dashboard message
      responses:
        '200':
          description: Public message returned
components:
  securitySchemes:
    cookieAuth:
      type: apiKey
      in: cookie
      name: ai_access_token
```

## Local development setup

### 1) Prepare frontend environment

Create `frontend/.env`:

```env
VITE_API_BASE_URL=http://localhost:3000/api
```

### 2) Prepare backend environment

Create a backend environment file in the `backend` folder:

```env
PORT=3000
NODE_ENV=development
FRONTEND_URL=http://localhost:5173
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
GOOGLE_REDIRECT_URI=http://localhost:3000/api/auth/google/callback
JWT_ACCESS_SECRET=replace-me
JWT_REFRESH_SECRET=replace-me
FIREBASE_PROJECT_ID=your-firebase-project-id
FIREBASE_SERVICE_ACCOUNT_JSON=
GOOGLE_APPLICATION_CREDENTIALS=./service-account.json
ALLOWED_EMAILS=allowed@example.com
```

### 3) Firebase setup

1. Create or open a Firebase project in Firebase Console.
2. Enable Firebase Authentication with Google Sign-In.
3. In Google Cloud Console create OAuth credentials.
4. Download the Firebase service account JSON and save it as `backend/service-account.json` for local development. For Vercel, add the complete JSON contents as the `FIREBASE_SERVICE_ACCOUNT_JSON` environment variable in the backend project; do not commit the service-account file.
5. Add permitted login addresses to the Firestore `allowedUsers` collection using the lowercased email address as each document ID.

### 4) Deploy frontend and backend to Vercel

1. Deploy `backend/` as a Vercel project and `frontend/` as a separate Vercel project.
2. In the frontend project's Vercel environment variables, set `VITE_API_BASE_URL=/api`. The frontend Vercel rewrite proxies these requests to the backend so session cookies remain first-party.
3. Set the backend's `FRONTEND_URL` to the frontend's public URL.
4. Set the backend's `GOOGLE_REDIRECT_URI` to `https://ai-agent-react-alpha.vercel.app/api/auth/google/callback` and add the exact same URL to the OAuth client's Authorized redirect URIs in Google Cloud Console.
5. Keep the backend Vercel project's root directory set to `backend/`. Vercel hosts the API; GitHub Actions runs monitor checks so the worker does not consume Vercel Daemon quota.
6. Keep `FIREBASE_PROJECT_ID` and `FIREBASE_SERVICE_ACCOUNT_JSON` in the backend's Vercel environment. Add `RESEND_API_KEY` and `ALERT_FROM_EMAIL` there if email alerts should be delivered. The GitHub workflow does not need repository secrets.
7. Ensure GitHub Actions are enabled and the workflow is present on the repository's default branch. Run **Uptime monitor → Run workflow** once to verify OIDC authentication and Firestore access.

The workflow uses standard runners, which are free for public repositories. It invokes a Vercel Function, so that work also counts toward the backend project's included Vercel usage. GitHub scheduled runs are best-effort, not a continuous process or an uptime guarantee; checks may start late or be skipped during service load. Vercel, Firebase, and email providers can pause service or charge if usage exceeds their included free allowances.

### 5) Start the backend

```bash
cd backend
npm install
npm run dev
```

The backend will run on:

```text
http://localhost:3000
```

### 5) Start the frontend

```bash
cd frontend
npm install
npm run dev
```

The frontend will run on:

```text
http://localhost:5173
```

### 6) Test flow

1. Open `http://localhost:5173`
2. Click `Kontynuuj z Google`
3. Confirm the Google login
4. The backend sets HttpOnly cookies and redirects back to the frontend callback route
5. The frontend calls `/api/me`, then requests data from the protected dashboard endpoint

## Production checklist

1. Use distinct, high-entropy JWT secrets and keep all credentials outside source control.
2. Configure Firebase in production; Firestore-backed allowlists, monitor data, and refresh-token revocations are required.
3. Keep the frontend origin, OAuth redirect URI, and CORS configuration aligned.
4. Use HTTPS in production and review trusted proxy settings for the deployment platform.
5. Add centralized monitoring and structured, redacted logs before scaling the worker horizontally.

## Copilot instructions for creating the Node.js backend

Use the following instructions when generating the backend with Copilot.

### Goal

Create a Node.js backend that matches the current frontend authentication and dashboard flow.

### Stack recommendation

- Runtime: Node.js + TypeScript
- Framework: Express.js or Fastify
- Auth: Google OAuth Authorization Code flow, JWT access tokens, HttpOnly cookies, refresh-token rotation
- Database: PostgreSQL or MongoDB
- Validation: Zod or Joi
- Password hashing: not needed for OAuth-only flow
- Environment config: dotenv

### Required backend behavior

1. Implement the following routes:
   - GET /api/auth/google/login
   - GET /api/auth/google/callback
   - POST /api/auth/refresh
   - POST /api/auth/logout
   - GET /api/me
   - GET /api/dashboard
   - POST /api/dashboard/message

2. Use Google OAuth flow based on Authorization Code and server-side state validation.
3. On successful Google login:
   - verify the returned user information,
   - create or update the user record,
   - issue an access token,
   - issue a refresh token,
   - return a session result to the frontend.

4. Protect the dashboard route with authentication middleware.
5. Validate access token on every protected request.
6. If the token is expired or invalid, return 401.
7. If the user is not authorized, return 403.
8. Use secure cookie settings in production:
   - httpOnly: true
   - secure: true
   - sameSite: 'lax' or 'strict'

### Suggested project structure

```text
src/
  config/
  controllers/
  middleware/
  routes/
  services/
  utils/
  app.ts
  server.ts
```

### Suggested environment variables

```env
PORT=3000
NODE_ENV=development
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
GOOGLE_REDIRECT_URI=http://localhost:3000/api/auth/google/callback
JWT_ACCESS_SECRET=replace-me
JWT_REFRESH_SECRET=replace-me
FRONTEND_URL=http://localhost:5173
```

### Backend implementation requirements

- Use HTTPS in production.
- Add CORS for the frontend origin.
- Add validation for request bodies and query params.
- Add consistent error responses:

```json
{
  "success": false,
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Invalid or expired session"
  }
}
```

- Add logging for auth events.
- Add rate limiting for login and refresh endpoints.
- Add refresh token rotation.
- Add logout revocation logic.

### Frontend mapping

Map the current frontend mock calls to these backend endpoints:

- authenticateUser(...) -> GET /api/auth/google/callback
- refreshAccessToken(...) -> POST /api/auth/refresh
- fetchDashboardData(...) -> GET /api/dashboard
- submitDashboardMessage(...) -> POST /api/dashboard/message

### Acceptance criteria

The backend is complete when:

- the user can sign in with Google,
- the backend issues access and refresh tokens,
- protected routes require authentication,
- dashboard data is returned only for authorized users,
- logout invalidates the session,
- expired tokens return 401.
