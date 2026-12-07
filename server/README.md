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
├── constants/           HTTP status codes, API error codes
├── models/              Mongoose schemas (User, RefreshToken, Payment)
├── validators/          Reusable rules + request schemas per feature
├── middleware/          protect/authorize, validate, rate limiters, error handler
├── services/            Business logic (authService, tokenService)
├── controllers/         Thin HTTP handlers that call services
├── routes/              index.js mounts every feature router under /api
└── utils/               ApiError, sendSuccess, asyncHandler, token & cookie helpers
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

### Payments (Razorpay)
- `POST /api/payment/create-order` — Create Razorpay order (Authenticated).
- `POST /api/payment/verify-signature` — Cryptographic signature check & account upgrade to `paid: true` (Authenticated).
- `POST /api/payment/webhook` — Razorpay webhook event listener.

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
