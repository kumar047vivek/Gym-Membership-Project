# FitTrack Frontend

React + Vite administrative dashboard for the **FitTrack Gym Membership & Loyalty Management System**.

## Project Description

FitTrack enables gym owners and authorized staff to register and manage members, track membership expiry dates and renewals, record daily attendance, view interactive per-member monthly attendance calendars with streak and consistency calculations, manage loyalty points and referrals, and monitor real-time gym KPIs.

## Tech Stack

- **React 18** (functional components & hooks)
- **Vite 6** (dev server, bundling, route-level code splitting)
- **React Router DOM 7** (protected client-side routing)
- **Tailwind CSS 3** (responsive UI styling)
- **Axios** (centralized API client with interceptors)
- **React Context API** (authentication & session state)
- **React Hook Form** (validated forms)
- **Recharts** (membership & attendance charts)
- **Lucide React** (icons)
- **React Hot Toast** (notifications)
- **date-fns** (date formatting)

## Prerequisites

- Node.js `>= 18` (tested on Node `24.14.0`)
- npm `>= 9`
- A running FitTrack Backend API (local or deployed on Render)

## Installation

```bash
cd frontend
npm install
```

## Environment Configuration

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

Set the backend API base URL:

```env
VITE_API_URL=http://localhost:5000/api
```

> **Important:** All API requests go through the centralized Axios instance in `src/services/api.js`, which reads `import.meta.env.VITE_API_URL`. Never hardcode backend URLs or commit `.env` files.

## Local Development

```bash
npm run dev
```

The app runs on `http://localhost:5173`. Ensure the backend `CLIENT_URL` environment variable includes `http://localhost:5173` for CORS.

## Production Build

```bash
npm run build
npm run preview
```

Build output is written to `dist/`.

## Code Quality

```bash
npm run lint
```

## Vercel Deployment

Deploy directly from the `client` branch:

| Setting | Value |
| --- | --- |
| Git repository | FitTrack repository |
| Production branch | `client` |
| Root directory | `frontend` |
| Build command | `npm run build` |
| Output directory | `dist` |
| Framework preset | `Vite` |

### Vercel Environment Variable

```env
VITE_API_URL=https://your-render-backend.onrender.com/api
```

### SPA Routing Fallback

`vercel.json` is already included at `frontend/vercel.json` to rewrite all routes to `/index.html`, ensuring nested React routes (such as `/members/:id`) work cleanly on browser refresh.

## Authentication Transport Note

The frontend attaches JWT tokens via the `Authorization: Bearer <token>` header using an Axios request interceptor and clears sessions automatically on `401` responses via a response interceptor. Storing the token in `localStorage` ensures session persistence across page refreshes and avoids cross-origin third-party cookie restrictions between Vercel and Render. Always deploy over HTTPS and keep Helmet security headers enabled on the backend.
