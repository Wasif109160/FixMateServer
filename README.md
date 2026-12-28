# FixMate Server (Express + MongoDB + Stripe)

Backend REST API for **FixMate** — Smart Device & Home Appliance Repair Service Booking Platform.

- **Live API URL:** `https://fixmate-server.vercel.app` (placeholder)

## Test Credentials

- **Admin:** `admin@fixmate.io` / `Admin123!`
- **Technician:** `tech1@fixmate.io` / `Tech123!`
- **Customer:** `customer1@fixmate.io` / `Customer123!`

## Tech Stack & Packages

- `express` — HTTP server & routing
- `mongodb` — Official MongoDB Node.js native driver (cached connection for serverless)
- `jsonwebtoken` — HS256 JWT verification
- `cors` — Origin-restricted CORS with credentials
- `dotenv` — Environment variable loading
- `stripe` — Stripe Checkout Sessions & Webhook signature verification
- `helmet` — Security headers
- `morgan` — Request logging

## Environment Variables (`server/.env`)

- `PORT`
- `MONGODB_URI`
- `DB_NAME`
- `JWT_SECRET` (must match `client/.env.local`)
- `CLIENT_URL` (comma-separated allowed origins)
- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET`

## Setup & Run

```bash
npm install
cp .env.example .env
# Fill in MongoDB URI, JWT_SECRET, CLIENT_URL, and Stripe keys
npm run dev
```

### Seed Services, Bookings & Payments

```bash
npm run seed
```

## API Endpoints

### Public
- `GET /api/health` — Health check
- `GET /api/services` — Approved & available services (`search`, `category`, `serviceMode`, `sort`, `page`, `limit`, `latest`)
- `GET /api/services/:id` — Service details + technician summary
- `GET /api/stats` — Public platform statistics

### Authenticated (Any Role)
- `PATCH /api/users/profile` — Update own `name`, `phone`, `area`, `bio`, `image`

### Customer (`verifyToken` + `verifyCustomer`)
- `POST /api/bookings` — Create repair request (duplicate active booking prevention)
- `GET /api/bookings/my` — List own bookings
- `PATCH /api/bookings/:id/cancel` — Cancel own `requested` booking
- `POST /api/payments/create-checkout-session` — Create Stripe Checkout session for completed unpaid booking
- `GET /api/payments/verify?session_id=...` — Verify & idempotently finalize payment
- `GET /api/payments/my` — Customer payment history

### Technician (`verifyToken` + `verifyTechnician`)
- `POST /api/services` — Create service (`pending` approval)
- `GET /api/services/mine/list` — List own services
- `PATCH /api/services/:id` — Edit own service (resets `approvalStatus` to `pending`)
- `DELETE /api/services/:id` — Delete own service
- `PATCH /api/services/:id/availability` — Toggle availability
- `GET /api/bookings/technician` — List assigned bookings
- `PATCH /api/bookings/:id/status` — Advance status (`accepted`, `rejected`, `in-progress`, `completed` with `finalAmount`)

### Admin (`verifyToken` + `verifyAdmin`)
- `GET /api/admin/users` — List all users
- `PATCH /api/admin/users/:id/role` — Update user role (cannot change own role)
- `GET /api/admin/services` — List services filtered by `approvalStatus`
- `PATCH /api/admin/services/:id/approval` — Approve or reject service
- `GET /api/admin/bookings` — List all bookings
- `GET /api/admin/payments` — List all payments + `totalRevenue`
- `GET /api/admin/stats` — Dashboard chart aggregations

### Stripe Webhook
- `POST /api/webhooks/stripe` — Raw-body webhook mounted before `express.json()`, handling `checkout.session.completed`

## Deployment (Vercel & Render)

- **Vercel:** `vercel.json` is configured to route all requests to `src/index.js` (which exports the Express `app`).
- **Render:** `render.yaml` is included with `buildCommand: npm install`, `startCommand: npm start`, and `healthCheckPath: /api/health`.
- Set `CLIENT_URL` to include your production client URL.
- Configure a Stripe Test Mode webhook pointing to `https://<your-server-domain>/api/webhooks/stripe` listening for `checkout.session.completed`, and set `STRIPE_WEBHOOK_SECRET`.
- Stripe test card: **`4242 4242 4242 4242`**.
