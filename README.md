# FitTrack Backend API

Production-ready Node.js, Express, and MongoDB REST API for the **FitTrack Gym Membership & Loyalty Management System**.

## Project Description

Provides secure JWT authentication, role-based access control (`admin` and `staff`), member management, membership plan and renewal history with historical price/duration snapshots, timezone-aware daily attendance check-ins, interactive monthly attendance calendar analytics (missed scheduled days, streaks, consistency percentage), idempotent loyalty point transactions, referral tracking, and live dashboard aggregations.

## Architecture

Modular MVC + Services architecture:

- `config/` — Environment validation & MongoDB connection management
- `models/` — 8 separate Mongoose schemas (`Staff`, `Member`, `MembershipPlan`, `Membership`, `Attendance`, `LoyaltyTransaction`, `Referral`, `LoyaltySettings`)
- `controllers/` — Request handling & consistent JSON responses
- `services/` — Reusable business logic & transactional workflows
- `routes/` — REST endpoint declarations mounted under `/api`
- `middleware/` — Auth, RBAC, validation, rate limiting, and centralized error handling
- `validators/` — `express-validator` schemas
- `utils/` — Timezone date math, expiry derivation, attendance calendar/streak computation, token generation, member code generator, transaction wrapper
- `scripts/` — Secure admin creation & idempotent seed scripts
- `tests/` — Automated Jest + Supertest integration tests backed by `mongodb-memory-server`

## Prerequisites

- Node.js `>= 18` (tested on Node `24.14.0`)
- npm `>= 9`
- MongoDB Atlas cluster (recommended for production) or MongoDB replica set

## Installation

```bash
cd backend
npm install
```

## MongoDB Atlas Configuration

1. Create a cluster in [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Create a database user with read/write access.
3. Under **Network Access**, allow your local IP (for development) and Render's outbound IPs (or `0.0.0.0/0` only if required with strong credentials).
4. Copy the connection string into `MONGO_URI` in `.env`. Never expose `MONGO_URI` in frontend code or commit `.env`.

> **Transactions & Consistency:** Multi-document operations use MongoDB transactions automatically when connected to a replica set or MongoDB Atlas (`hello.setName` / `isdbgrid`). When running against a standalone MongoDB instance, `utils/transaction.js` falls back to sequential atomic operations protected by unique compound indexes, unique `idempotencyKey` constraints, and compensating rollbacks.

## Environment Variables

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

```env
PORT=5000
NODE_ENV=development
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=1d
CLIENT_URL=http://localhost:5173
GYM_TIMEZONE=Asia/Kolkata
ADMIN_NAME=Gym Administrator
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=change_this_password
```

The server validates `MONGO_URI` and `JWT_SECRET` at startup and exits immediately if missing.

## Initial Admin Creation (No Public Registration)

Public staff registration is intentionally disabled. Create the initial administrator via environment variables:

```bash
npm run create:admin
```

The script reads `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` from `.env`, hashes the password with `bcrypt`, and skips creation if the email already exists.

## Database Seeding

Seed the initial membership plans (`Basic`, `Premium`, `Annual`) and default global loyalty settings (`visit=10`, `renewal=50`, `referral=100`):

```bash
npm run seed:plans
npm run seed:loyalty
# or both:
npm run seed
```

Both scripts are idempotent and safe to re-run.

## Starting the Server

```bash
# Development (with nodemon)
npm run dev

# Production
npm start
```

Health check:

```
GET /api/health
```

Returns API health, live MongoDB connection state, and configured timezone without exposing any secrets.

## Running Automated Tests

```bash
npm test
```

The test suite runs against an isolated real MongoDB engine (`mongodb-memory-server`) and validates:

- Authentication, invalid credentials, inactive accounts, RBAC protection, `/api/health`
- Member registration, duplicate phone rejection, search/filter/update, admin-only delete, invalid ObjectId handling
- Attendance check-in, +10 visit points, duplicate check-in rejection, expired member rejection, interactive calendar & streaks
- Plan creation/editing, historical price snapshots, renewal date extension, +50 renewal points, expiring/expired filters
- Referral linking, self/duplicate referral rejection, single reward issuance, admin loyalty adjustments, non-negative balance guard, live dashboard statistics

## Render Deployment

Deploy directly from the `server` branch:

| Setting | Value |
| --- | --- |
| Git repository | FitTrack repository |
| Production branch | `server` |
| Root directory | `backend` |
| Build command | `npm install` |
| Start command | `npm start` |

Configure the following Render environment variables:

- `PORT` (automatically assigned by Render)
- `NODE_ENV=production`
- `MONGO_URI`
- `JWT_SECRET`
- `JWT_EXPIRES_IN=1d`
- `CLIENT_URL=https://your-vercel-app.vercel.app`
- `GYM_TIMEZONE=Asia/Kolkata`

## API Reference

Base URL: `/api`

All responses follow a consistent envelope:

```json
{ "success": true, "message": "Operation successful", "data": {} }
```

```json
{ "success": false, "message": "Validation failed", "errors": [] }
```

### Auth
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/auth/login` | Public (rate limited) | Staff/admin login |
| `GET` | `/auth/me` | Authenticated | Current staff profile |
| `POST` | `/auth/logout` | Authenticated | Logout acknowledgement |

### Staff (Admin Only)
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/staff` | Admin | List staff accounts |
| `POST` | `/staff` | Admin | Create staff account |
| `GET` | `/staff/:id` | Admin | Get staff details |
| `PUT` | `/staff/:id` | Admin | Update staff account |
| `PATCH` | `/staff/:id/status` | Admin | Activate/deactivate staff |

### Members
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/members` | Authenticated | List, search, filter, sort, paginate members |
| `POST` | `/members` | Authenticated | Register member + initial membership + optional referral |
| `GET` | `/members/:id` | Authenticated | Member details + membership history |
| `PUT` | `/members/:id` | Authenticated | Update member profile |
| `DELETE` | `/members/:id` | Admin | Delete member and related records |
| `GET` | `/members/:id/attendance` | Authenticated | Member attendance records |
| `GET` | `/members/:id/attendance/calendar?month=1&year=2027` | Authenticated | Monthly interactive calendar, streaks & consistency |
| `PUT` | `/members/:id/attendance-schedule` | Admin | Update daily/custom weekly schedule |
| `GET` | `/members/:id/loyalty` | Authenticated | Member loyalty breakdown & transactions |
| `GET` | `/members/:id/referrals` | Authenticated | Referrer & referred members |

### Plans & Memberships
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/plans` | Authenticated | List plans with record counts |
| `POST` | `/plans` | Admin | Create plan |
| `GET` | `/plans/:id` | Authenticated | Plan details |
| `PUT` | `/plans/:id` | Admin | Update plan |
| `PATCH` | `/plans/:id/status` | Admin | Activate/deactivate plan |
| `GET` | `/memberships` | Authenticated | Membership history & filters |
| `POST` | `/memberships/assign` | Authenticated | Assign membership |
| `POST` | `/memberships/:id/renew` | Authenticated | Renew membership (by memberId or membershipId) |
| `GET` | `/memberships/expiring` | Authenticated | Memberships expiring within 7 days |
| `GET` | `/memberships/expired` | Authenticated | Expired memberships |

### Attendance
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/attendance/check-in` | Authenticated | Check in active member (+visit points) |
| `GET` | `/attendance` | Authenticated | Attendance history with search & date filter |
| `GET` | `/attendance/today` | Authenticated | Today's attendance list |
| `GET` | `/attendance/:id` | Authenticated | Single attendance record |

### Loyalty
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/loyalty/settings` | Authenticated | Get reward point rules |
| `PUT` | `/loyalty/settings` | Admin | Update reward point rules |
| `POST` | `/loyalty/adjust` | Admin | Manual +/- adjustment with reason |
| `GET` | `/loyalty/transactions` | Authenticated | Paginated loyalty transactions |
| `GET` | `/loyalty/member/:memberId` | Authenticated | Member loyalty history & breakdown |

### Referrals
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/referrals` | Authenticated | Record referral relationship |
| `GET` | `/referrals` | Authenticated | Paginated referrals & summary stats |
| `GET` | `/referrals/:id` | Authenticated | Referral details |

### Dashboard
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/dashboard/overview` | Authenticated | 6 KPI cards + membership overview chart |
| `GET` | `/dashboard/attendance` | Authenticated | Last 7 days daily attendance chart |
| `GET` | `/dashboard/recent-members` | Authenticated | 5 most recently registered members |
| `GET` | `/dashboard/expiring-memberships` | Authenticated | Expiring within 7 days reminders |
| `GET` | `/dashboard/recent-activities` | Authenticated | Unified recent activity feed |
