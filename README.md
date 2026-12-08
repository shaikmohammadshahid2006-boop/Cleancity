# Clean City — Smart Waste Management & Public Sanitation Platform

Clean City is a full-stack MERN (MongoDB Atlas, Express.js, React.js, Node.js) civic sanitation platform with strict role-based access control, interactive OpenStreetMap/Leaflet geolocation, real-time private Citizen-to-Worker Socket.IO messaging, before-and-after completion proof uploads, and an operational Admin monitoring dashboard.

---

## Architecture Overview

```text
Cleancity/
├── backend/
│   ├── src/
│   │   ├── config/          # Environment validation, MongoDB Atlas connection, domain constants
│   │   ├── controllers/     # auth, user, complaint, worker, message, notification, admin, activity
│   │   ├── middleware/      # JWT auth, role/ownership guards, Multer validation, rate limiters, errors
│   │   ├── models/          # User, Complaint, Message, Notification, ActivityLog (with indexes)
│   │   ├── routes/          # /api/auth, /users, /complaints, /workers, /messages, /notifications, /admin, /activity
│   │   ├── services/        # Admin seeding, Cloudinary/local image storage, real-time notifications
│   │   ├── sockets/         # Authenticated Socket.IO private chat & notification handler
│   │   ├── utils/           # AppError, JWT helpers, constant-time secret verification
│   │   ├── app.js           # Express app with Helmet, CORS, rate limiting, and API routes
│   │   └── server.js        # HTTP server + Socket.IO + DB + Admin seed bootstrap
│   ├── tests/
│   │   └── integration.test.js
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/      # Layouts, Leaflet map picker/viewer, PrivateChatPanel, StatCard, StatusBadge
│   │   ├── constants/       # Categories, statuses, media URL helpers
│   │   ├── context/         # AuthContext, SocketContext
│   │   ├── pages/           # public/, citizen/, worker/, admin/
│   │   └── services/        # Axios API client
│   ├── vercel.json          # SPA rewrite rules for Vercel
│   └── .env.example
└── render.yaml              # Render deployment blueprint for backend
```

---

## Security & Role Isolation Rules

1. **Citizen (`citizen`)**
   - Registers and logs in via email + personal password.
   - Can submit geotagged complaints with photographs, track status updates, and chat privately with the assigned field worker.
   - **Backend Privacy**: Cannot view other citizens' complaints, photos, coordinates, or private messages (`403 Forbidden`).

2. **Field Worker (`worker`)**
   - Registration and login both require the **Shared Worker Access Password** (`WORKER_ACCESS_PASSWORD`), verified server-side using constant-time hashing comparison (`crypto.timingSafeEqual`). It is never stored in MongoDB or exposed to the frontend.
   - Sees only tasks assigned to them, launches Google Maps directions (`https://www.google.com/maps/dir/?api=1&destination=LAT,LNG`), updates status (`In Progress`, `Completed`), and uploads before-and-after completion proof photographs.

3. **Administrator (`admin`)**
   - Automatically seeded at startup if missing using `ADMIN_EMAIL` (`shaikmohammadshahid2006@gmail.com`) and `ADMIN_PASSWORD` (hashed with `bcrypt`). Existing admin passwords are never overwritten on restart.
   - Monitors real-time database metrics, assigns pending complaints to active field workers, detects delayed tasks, inspects completion proof, and verifies completed tasks.
   - **Admin Privacy Restriction**: Express `/api/messages/*` and Socket.IO chat rooms explicitly reject `admin` requests (`403 Forbidden`) so administrators never read private citizen-worker conversations.

---

## Required Environment Variables

### Backend (`backend/.env`)

| Variable | Required | Description |
| --- | --- | --- |
| `PORT` | No (default `5000`) | HTTP server port |
| `NODE_ENV` | Yes | `development` or `production` |
| `MONGODB_URI` | Yes | MongoDB Atlas connection string |
| `JWT_SECRET` | Yes | Strong random secret (e.g., 64+ chars) for signing JWTs |
| `JWT_EXPIRES_IN` | No (default `7d`) | JWT token expiration |
| `ADMIN_EMAIL` | Yes | Initial admin email (`shaikmohammadshahid2006@gmail.com`) |
| `ADMIN_PASSWORD` | Yes | Initial admin password (hashed with bcrypt on seed) |
| `WORKER_ACCESS_PASSWORD` | Yes | Shared passcode required for worker registration & login |
| `CLIENT_URL` | Yes | Comma-separated allowed frontend origins for CORS & Socket.IO |
| `STORAGE_DRIVER` | Yes | `cloudinary` (production) or `local` (development/testing) |
| `CLOUDINARY_CLOUD_NAME` | Prod Required | Cloudinary Cloud Name for persistent image storage |
| `CLOUDINARY_API_KEY` | Prod Required | Cloudinary API Key |
| `CLOUDINARY_API_SECRET` | Prod Required | Cloudinary API Secret |
| `DELAYED_TASK_HOURS` | No (default `48`) | Hours without update before an open task is flagged delayed |

### Frontend (`frontend/.env`)

| Variable | Required | Description |
| --- | --- | --- |
| `VITE_API_URL` | Yes | Backend API base URL (e.g., `http://localhost:5000/api`) |
| `VITE_SOCKET_URL` | Yes | Backend Socket.IO server URL (e.g., `http://localhost:5000`) |

---

## External Services & Keys Setup

- **MongoDB Atlas (Database)** — Free M0 tier available (no paid plan required for development/staging):
  1. Create an account at [MongoDB Atlas](https://www.mongodb.com/atlas) and deploy a cluster.
  2. Under **Database Access**, create a database user and password.
  3. Under **Network Access**, allow your Render outbound IPs or `0.0.0.0/0` (for cloud hosting).
  4. Copy the driver connection string into `MONGODB_URI` in `backend/.env`.

- **Cloudinary (Persistent Image Storage)** — Free tier available (required in production because Render's local disk is ephemeral):
  1. Sign up at [Cloudinary](https://cloudinary.com/).
  2. From the **Programmable Media Dashboard**, copy **Cloud Name**, **API Key**, and **API Secret**.
  3. Set `STORAGE_DRIVER=cloudinary` and populate `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` in `backend/.env`.
  4. In local development (`NODE_ENV=development` and `STORAGE_DRIVER=local`), uploaded images are stored safely in `backend/uploads/`.

- **Maps & Navigation (No Paid Key Required)**
  - Interactive maps use **Leaflet + OpenStreetMap** tiles and **Nominatim** reverse geocoding.
  - Worker navigation opens standard **Google Maps Directions** URLs (`https://www.google.com/maps/dir/?api=1&destination=LAT,LNG`), which require **no paid Google Maps API key**.

---

## Local Development Setup

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env
# Edit backend/.env with your MONGODB_URI, JWT_SECRET, ADMIN_PASSWORD, WORKER_ACCESS_PASSWORD
npm run dev
```

### 2. Frontend

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Running Tests & Production Build Verification

### Backend Integration & Security Tests
Uses `mongodb-memory-server` to test real Mongoose models, indexes, bcrypt hashing, JWT auth, citizen isolation, worker shared access password enforcement, Socket.IO room authorization, admin privacy restrictions, proof uploads, and delayed task detection:

```bash
cd backend
npm test
```

### Frontend Production Build

```bash
cd frontend
npm run build
```

---

## Deployment Instructions

### Backend on Render
1. Push this repository to GitHub/GitLab.
2. Create a new **Web Service** on [Render](https://render.com/) (or use the included `render.yaml` Blueprint) with Root Directory `backend`, Build Command `npm install`, Start Command `npm start`.
3. Configure all environment variables (`NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `WORKER_ACCESS_PASSWORD`, `CLIENT_URL`, `STORAGE_DRIVER=cloudinary`, `CLOUDINARY_*`).
4. Verify health at `https://<your-render-service>.onrender.com/api/health`.

### Frontend on Vercel
1. Import the project in [Vercel](https://vercel.com/) with Root Directory `frontend` and Framework Preset **Vite**.
2. `frontend/vercel.json` is already included to rewrite SPA routes to `/index.html`.
3. Set `VITE_API_URL=https://<your-render-service>.onrender.com/api` and `VITE_SOCKET_URL=https://<your-render-service>.onrender.com`.
4. Add your deployed Vercel URL (`https://<your-app>.vercel.app`) to `CLIENT_URL` in Render's backend environment variables.
