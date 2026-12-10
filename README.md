# RE:CLAIM AI — Intelligent Agentic Lost & Found Platform

RE:CLAIM AI is a full-stack, AI-powered Lost & Found recovery platform built for educational institutions, public venues, and large events. It pairs **multimodal AI analysis** (Google Gemini + transparent deterministic fallback) with a **6-agent orchestration architecture**, **weighted spatio-temporal matching**, **zero-leak ownership verification**, **real-time Socket.IO alerts & messaging**, and a **7-stage recovery tracker**.

---

## Key Features

- **Landing & Public Directory**: Animated AI matching hero, live platform counters, interactive campus directory with PII redaction, How It Works, and AI Technology breakdowns.
- **Role-Based Authentication**: JWT auth supporting `Student / General User`, `Finder / Volunteer`, and `Administrator`, including Sign Up, Sign In, Forgot/Reset Password, and 1-click Demo Login.
- **Multi-Step Lost & Found Reporting**: Drag-and-drop multi-image upload, OpenStreetMap/Leaflet coordinate picker + campus presets, private verification cues (never exposed publicly), and anonymous found submissions.
- **Weighted AI Matching Engine**:
  - Image Similarity (`30%`)
  - Description Similarity (`25%`)
  - Item Attributes & Brand (`20%`)
  - Geographical Distance (`15%`, Haversine meters)
  - Time Proximity (`10%`)
  - Clearly distinguishes `Gemini Multimodal AI`, `Deterministic Fallback AI`, and `Simulated Demo AI`, and explicitly notes that AI confidence never proves ownership alone.
- **6-Agent Backend Architecture + Agent Activity Center**:
  - `Report Analysis Agent`
  - `Image Analysis Agent`
  - `Matchmaking Agent`
  - `Verification Agent`
  - `Notification Agent`
  - `Recovery Coordinator Agent`
- **Zero-Leak Ownership Verification**: Dynamic questions derived from private characteristics; reference answers are stripped from claimant responses and evaluated by the Verification Agent with suspicious-answer flagging.
- **7-Stage Recovery Workflow**: `Report Submitted` → `AI Analysis Completed` → `Potential Match Found` → `Ownership Verification` → `Finder Confirmation` → `Collection Scheduled` → `Item Successfully Recovered` (requires dual confirmation).
- **Administrator Console**: Platform KPIs, Recharts analytics, report moderation (Approve / Flag / Reject), verification review, dispute resolution, and user role/suspension controls.

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS, Framer Motion, Lucide React, Recharts, Leaflet + OpenStreetMap, Socket.IO Client.
- **Backend**: Node.js, Express.js, MongoDB + Mongoose (with automatic `mongodb-memory-server` fallback for zero-config local/demo runs), JWT, Multer, Socket.IO.
- **AI**: Google Gemini Multimodal JSON API (`GEMINI_API_KEY` optional) + transparent deterministic NLP & geo-temporal fallback engine.

---

## Environment Variables

Copy `.env.example` to `.env` in the project root (or `server/.env`):

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=
USE_IN_MEMORY_DB=true
JWT_SECRET=reclaim_ai_super_secret_jwt_key_change_in_production
JWT_EXPIRES_IN=7d
GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.5-flash

# Firebase & Google Authentication (Web App Config - shared with Vite)
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=

CLIENT_URL=http://localhost:5173
```

---

## Database Setup & Local Development

### 1. Install Dependencies
```bash
npm run install:all
```

### 2. Database Options
- **Zero-Config Embedded MongoDB (Default)**: Leave `MONGODB_URI` blank and `USE_IN_MEMORY_DB=true`. On startup, the server spins up a real MongoDB instance via `mongodb-memory-server` and automatically seeds **10 lost items, 10 found items, 8 AI matches, sample users, verification sessions, recovery cases, notifications, conversations, and agent logs**.
- **External / Local MongoDB**: Set `MONGODB_URI=mongodb://127.0.0.1:27017/reclaim_ai` (or a MongoDB Atlas URI) and `USE_IN_MEMORY_DB=false`. To manually re-seed an external database:
  ```bash
  npm run seed
  ```

### 3. Run in Development
```bash
npm run dev
```
- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000`

### 4. Production Build & Run
```bash
npm run build
npm start
```

### 5. Run Automated API & Workflow Tests
```bash
npm test
```

---

## Demo Accounts

| Role | Email | Password |
| :--- | :--- | :--- |
| **Student / Owner** | `student@reclaim.ai` | `Password123!` |
| **Finder / Volunteer** | `finder@reclaim.ai` | `Password123!` |
| **Administrator** | `admin@reclaim.ai` | `Password123!` |
