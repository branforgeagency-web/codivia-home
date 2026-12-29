# Codivia MERN Stack Backend

Production-ready Node.js, Express & MongoDB backend for the Codivia Medical Coding Platform.

---

## Features
- **User Authentication**: Registration & login with `bcrypt` (12 rounds), short-lived JWT access tokens and rotating refresh tokens (httpOnly cookie, hashed in MongoDB, reuse detection).
- **MongoDB Schema**: User profiles, medical specialty tracks, practice stats, audit scores, and payment history.
- **Razorpay Payments**: Server-side order creation (`/api/v1/payment/create-order`), cryptographic HMAC-SHA256 signature verification (`/api/v1/payment/verify-signature`), and asynchronous Webhooks (`/api/v1/payment/webhook`).
- **Security**: Equipped with `helmet`, `cors`, `morgan`, and centralized error handling.

---

## 1. Local Setup

1. **Install dependencies**:
   ```bash
   cd server
   npm install
   ```

2. **Configure Environment Variables**:
   Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
   Edit `.env` with your MongoDB connection string and two **different** long random JWT secrets
   (generate with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`).
   `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` are required when `NODE_ENV=production`.
   `CLIENT_URL` accepts a comma-separated list of allowed frontend origins (CORS).

3. **Start Server**:
   ```bash
   npm run dev    # with nodemon auto-reload
   # or
   npm start      # standard node
   ```

4. **Verify Health**:
   Visit `http://localhost:5000/api/v1/health` in your browser.

---

## 2. Project Structure

```
server/
├── server.js            Starts the HTTP server after connecting to MongoDB
├── app.js               Express app: security middleware, CORS, routes, error handling
├── config/              env.js (all settings in one place), db.js
├── constants/           HTTP status codes, API error codes, payment statuses
├── models/              Mongoose schemas (User, RefreshToken, Payment, WebhookEvent, ...)
├── validators/          Reusable rules + request schemas per feature
├── middleware/          protect/authorize, validate, rate limiters, error handler
├── services/            Business logic (authService, tokenService, paymentService, razorpayGateway)
├── jobs/                paymentReconciler: background safety net for unconfirmed payments
├── controllers/         Thin HTTP handlers that call services
├── routes/              index.js mounts every feature router under /api
└── utils/               ApiError, sendSuccess, asyncHandler, token, cookie & crypto helpers
```

Request flow: `route → rate limiter → validate(schema) → controller → service → model`.
Adding a feature: create `validators/xValidators.js`, `services/xService.js`, `controllers/xController.js`, `routes/xRoutes.js`, then mount it in `routes/index.js`.

## 3. API Endpoints

Success responses: `{ "success": true, "message": "...", ...payload }`. Errors:
`{ "success": false, "code": "ERROR_CODE", "message": "...", "errors": [{ "field", "message" }] }`.

### Authentication

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| POST | `/api/v1/auth/register` | Public (rate limited) | Create account, returns `user` + `tokens`, also sets refresh cookie |
| POST | `/api/v1/auth/login` | Public (rate limited) | Sign in (`rememberMe` false = session-only cookie) |
| POST | `/api/v1/auth/refresh` | Refresh token (body or cookie) | Rotates the refresh token, returns new `tokens` + `user` |
| POST | `/api/v1/auth/logout` | Refresh token (body or cookie) | Revokes the current session and clears the cookie |
| POST | `/api/v1/auth/logout-all` | Bearer token | Revokes every session of the user |
| GET | `/api/v1/auth/me` | Bearer token | Current user profile |

```json
POST /api/v1/auth/register
{ "name": "Priya Sharma", "email": "priya@example.com", "password": "Codivia@123", "phone": "9876543210", "organization": "ABC College" }
```

Register / login / refresh response:

```json
{
  "success": true,
  "message": "Signed in successfully.",
  "user": { "id": "...", "name": "...", "email": "...", "role": "student", "phone": "...", "organization": "...", "paid": false },
  "tokens": {
    "access":  { "token": "eyJ...", "expiresAt": "2026-12-04T09:00:00.000Z" },
    "refresh": { "token": "eyJ...", "expiresAt": "2026-12-11T08:45:00.000Z" }
  }
}
```

`/refresh` and `/logout` read the refresh token from the body (`{ "refreshToken": "..." }`) or, for the web app, from the httpOnly cookie.

Database: this app shares the `Codivia` MongoDB database with the main platform and uses the **same `users` collection** (same accounts, same fields; no extra fields are written). New students get a `studentId` (`STU-00016`, ...) from the shared `counters` collection, exactly like the platform. Inactive (`status` not `active`) or soft-deleted (`deletedAt` set) users cannot sign in, and changing `passwordChangedAt` ends existing sessions. This site keeps its own sessions in `home_refresh_tokens` and payments in `home_payments` (enrolment = a captured payment there). Collection names live in `constants/collections.js`.

Token model:
- **Access token**: JWT, 15 minutes, sent as `Authorization: Bearer <token>`. The client keeps it in memory only.
- **Refresh token**: JWT, 7 days, `httpOnly` cookie `codivia_rt` scoped to `/api/v1/auth`. Stored as a SHA-256 hash and rotated on every refresh. Presenting an already-rotated token revokes the whole session family (theft detection); a 10-second grace window tolerates parallel tabs.
- Cross-site deployments (frontend and API on different domains) use `SameSite=None; Secure` automatically in production; override with `COOKIE_SAME_SITE` / `COOKIE_DOMAIN` if needed.

### Certificate verification (public)

| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| POST | `/api/v1/certificates/verify/number` | Public (rate limited) | `{ certificateNo }` → that certificate |
| POST | `/api/v1/certificates/verify/student` | Public (rate limited) | `{ studentId, name }` → every certificate of the student. Both must match |

Used by the website's `/verify-certificate` page. Reads the tool's `certificates` collection and returns only what is printed on the certificate. Every miss gets the same `404`, so student IDs can't be discovered. Failed checks are limited per visitor and per student ID (`constants/certificateConstants.js`); the counters are in memory, so they are per server instance.

### Payments (Razorpay)

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/api/v1/payment/config` | Public | `{ enabled, appUrl }`: whether Razorpay keys are configured, and the Codivia page where buyers choose their charts |
| POST | `/api/v1/payment/quote` | Bearer | `{ packageId, couponCode? }` → price, discount and amount to pay |
| POST | `/api/v1/payment/orders` | Bearer | `{ packageId, couponCode? }` → Razorpay checkout options. Price is read from the `packages` collection, never from the client |
| POST | `/api/v1/payment/verify` | Bearer | `{ orderId, paymentId, signature }` from Checkout. `200` paid, `202` still confirming |
| GET | `/api/v1/payment/orders/:orderId` | Bearer | Order status; re-checks with Razorpay while unsettled |
| POST | `/api/v1/payment/orders/:orderId/attempts` | Bearer | `{ outcome: dismissed\|failed, code?, reason? }`: informational, also re-checks with Razorpay |
| GET | `/api/v1/payment/purchases` | Bearer | The user's paid packages with access expiry |
| POST | `/api/v1/payment/webhook` | Razorpay signature | Webhook receiver (raw body, HMAC verified, deduplicated) |

Setup: set `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` and `RAZORPAY_WEBHOOK_SECRET` (see `.env.example`). Without keys the API starts normally and payment endpoints return `503 PAYMENT_NOT_CONFIGURED`. In the Razorpay Dashboard, enable **auto-capture** and add a webhook to `/api/v1/payment/webhook` for `payment.authorized`, `payment.captured`, `payment.failed`, `order.paid`, `refund.processed`. The client gets the key id from the order response; it is not set in the client.

**Codivia tool**: the same endpoints are served under `/api/v1/payment/integration` for the tool's server (`x-api-key` = `CODIVIA_TOOL_API_KEY`). Keep that key private and different from any partner key. This server tells the tool about sign-ups, payments and failed payments (once per order) (`services/toolService.js`); the tool sends the emails. Set `CODIVIA_TOOL_URL`, `CODIVIA_TOOL_API_URL` and `CODIVIA_TOOL_API_KEY`.

**Coupons** are created by the admin in the tool (`coupons` collection) and checked only here (`services/couponService.js`).

How a payment is protected:
- **Server-side pricing**: the client sends only `packageId` and a coupon code; amount and currency come from the database and are checked again against Razorpay's order and payment.
- **One open order per user + package**: a unique index on `openOrderKey` (plus in-process coalescing) makes repeated clicks, tabs and retries reuse one order, so a user can't be charged twice for one attempt.
- **Two-step verification**: the checkout HMAC signature is checked with a constant-time compare, then the payment is fetched from Razorpay to confirm order id, amount, currency and `captured` status.
- **Idempotent, atomic settlement**: checkout verify, webhook and reconciler use the same conditional update, so only one of them marks the order paid and the rest read the result.
- **Recovery**: if verification can't reach Razorpay, the order becomes `processing`. It is settled by the client polling the order status, by the webhook, or by the background reconciler (`PAYMENT_RECONCILE_INTERVAL_MINUTES`). Expired orders are closed only after Razorpay confirms they hold no successful payment.
- **Abuse limits**: per-account rate limits on order, verify and status endpoints. Gateway ids and signatures are format-validated. Forged signatures are counted and logged but never change a real order's state.

Records live in `home_payments` (`status`: `created → processing → captured`, or `expired` / `failed` / `refunded`) and `home_payment_webhook_events` (TTL dedupe).

---

## 4. Deploying to AWS

### Option A: AWS App Runner (Fastest & Easiest)
1. Push your repository to GitHub.
2. Go to AWS Console > **App Runner** > **Create service**.
3. Select your GitHub repository and set the runtime to `Node.js 18/20`.
4. Build command: `cd server && npm install`
5. Start command: `node server/server.js`
6. Add your Environment variables (`MONGODB_URI`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `CLIENT_URL`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`).

### Option B: AWS EC2 / Elastic Beanstalk
1. Launch an Ubuntu EC2 instance on AWS.
2. Install Node.js & PM2:
   ```bash
   sudo apt update && sudo apt install -y nodejs npm
   sudo npm install -g pm2
   ```
3. Clone repository, install dependencies in `server/`, and start with PM2:
   ```bash
   cd codivia-home/server
   npm install --production
   pm2 start server.js --name "codivia-api"
   pm2 startup && pm2 save
   ```
4. Set up Nginx as reverse proxy on port 80/443 pointing to `http://localhost:5000`.

### Database: MongoDB Atlas (Recommended for AWS)
1. Create a free M0 cluster on [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Create database user & allow network access (`0.0.0.0/0` or your AWS VPC IP).
3. Copy the SRV URI (e.g. `mongodb+srv://admin:<password>@cluster0.mongodb.net/codivia?retryWrites=true&w=majority`) and paste into `MONGODB_URI` in `.env`.
