# FitTrack — Gym Membership & Loyalty Management System

A full-stack, production-ready Gym Membership & Loyalty Management System designed for small and medium-sized gyms.

## Overall Architecture

```text
React + Vite Frontend (Vercel)  <-- HTTPS REST API (JWT Bearer) -->  Node.js + Express API (Render)  <-->  MongoDB Atlas
```

- **Frontend (`frontend/`)**: React 18, Vite, Tailwind CSS, React Router DOM, Axios, Recharts, React Hook Form, React Hot Toast, Lucide React, date-fns.
- **Backend (`backend/`)**: Node.js, Express, Mongoose, JWT, bcrypt, Helmet, CORS, express-rate-limit, express-validator, Morgan, date-fns.
- **Database**: MongoDB Atlas (8 collections with validation, indexes, snapshots, and idempotency keys).

## Core Features

- **Authentication & Role-Based Access Control**: Secure JWT authentication, bcrypt password hashing, rate-limited login, inactive account rejection, and server-side RBAC (`admin` and `staff`). No public registration endpoint.
- **Administrative Dashboard**: 6 real-time KPI cards, Membership Overview donut chart, 7-day Attendance bar chart, expiring within 7 days renewal reminders, 5 most recent registrations, and unified recent activity feed.
- **Member Management**: Registration with duplicate phone validation, auto-generated `FT-XXXX` member codes, searchable/filterable/sortable paginated directory, edit profile, admin-only delete with confirmation dialog, and 4-tab member profile (`Overview`, `Attendance`, `Loyalty`, `Referrals`).
- **Membership Plans & Renewals**: Seeded `Basic`, `Premium`, and `Annual` plans; admin create/edit/deactivate without breaking history; historical plan snapshots; automatic date-derived statuses (`active`, `expiring_soon`, `expired`, `cancelled`); smart renewal continuity (starts after expiry when active, or from renewal date when expired).
- **Daily Attendance Tracking**: Timezone-aware check-in (`Asia/Kolkata` default), rejects expired/cancelled members with clear renewal prompts, rejects duplicate same-day check-ins, and awards configurable visit loyalty points automatically.
- **Interactive Attendance Calendar**: Dedicated monthly calendar per member with color-coded statuses (**Green** attended, **Red** missed scheduled day, **Grey** inactive/not scheduled, **Blue** future), daily or custom weekly schedule modes (editable by admin), click-to-inspect day details, current & longest streaks calculated over *consecutive scheduled eligible days*, and consistency percentage.
- **Loyalty Points System**: Configurable point rules (default: +10 visit, +50 renewal, +100 referral), complete transaction ledger with idempotency keys preventing duplicate rewards, and admin manual positive/negative adjustments with non-negative balance protection.
- **Referral Management**: Link existing member as referrer during registration or manually, prevent self-referrals and duplicate referral links, award bonus points once after paid membership activation, and display bidirectional referral relationships on member profiles.

## Technology Stack

| Layer | Technologies |
| --- | --- |
| Frontend | React 18, Vite 6, Tailwind CSS, React Router DOM 7, Axios, React Hook Form, Recharts, Lucide React, React Hot Toast, date-fns |
| Backend | Node.js, Express 4, Mongoose 8, MongoDB Atlas, JWT, bcrypt, Helmet, CORS, express-rate-limit, express-validator, Morgan, date-fns |
| Testing | Jest, Supertest, mongodb-memory-server |
| Hosting | Vercel (`client` branch), Render (`server` branch), MongoDB Atlas |

## Screenshots

_Add screenshots after deploying or running locally:_
- Login Page
- Administrative Dashboard
- Member Directory & 4-Tab Profile
- Interactive Attendance Calendar
- Memberships & Renewals
- Loyalty & Referrals

## Repository & Branch Structure

The repository is structured with independent deployment branches:

- **`main`**: Integration branch containing both `frontend/` and `backend/` for unified local development.
- **`client`**: Independent frontend deployment branch (`frontend/` + `README.md` + `.gitignore`) deployed to **Vercel** (`Root directory: frontend`).
- **`server`**: Independent backend deployment branch (`backend/` + `README.md` + `.gitignore`) deployed to **Render** (`Root directory: backend`).

## Deployment Overview

1. **Database**: Create a MongoDB Atlas cluster and obtain `MONGO_URI`.
2. **Backend (Render)**: Deploy the `server` branch with root directory `backend`, build command `npm install`, start command `npm start`. Set `NODE_ENV`, `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CLIENT_URL`, and `GYM_TIMEZONE`. Run `npm run create:admin` and `npm run seed` once against Atlas.
3. **Frontend (Vercel)**: Deploy the `client` branch with root directory `frontend`, build command `npm run build`, output directory `dist`. Set `VITE_API_URL=https://your-render-backend.onrender.com/api`.

## Documentation Links

- [Frontend Documentation](./frontend/README.md)
- [Backend Documentation & API Reference](./backend/README.md)

## Quick Start (Local Development)

```bash
# 1. Backend
cd backend
npm install
cp .env.example .env   # Fill in MONGO_URI, JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD
npm run create:admin
npm run seed
npm run dev

# 2. Frontend (new terminal)
cd frontend
npm install
cp .env.example .env   # Defaults to http://localhost:5000/api
npm run dev
```

## Security Notes

- Never commit `.env` files, database credentials, JWT secrets, or real admin passwords.
- Public staff registration is disabled; all accounts are created by administrators or `npm run create:admin`.
- All role checks are enforced server-side.
- See [backend/README.md](./backend/README.md) and [frontend/README.md](./frontend/README.md) for authentication transport and transaction consistency notes.
