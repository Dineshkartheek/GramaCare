# GramaCare — Telemedicine for Rural India

A Smart India Hackathon project: a low-bandwidth, multilingual telemedicine platform that lets rural patients find doctors, book video consultations, upload reports, receive digital prescriptions and check symptoms, with an admin console for doctor approvals and platform oversight.

> **Build status:** All 5 phases complete, in a **single deployable root**. Auth and role-based access, doctor discovery and double-booking-safe appointments, Jitsi video rooms, protected report uploads, PDF prescriptions, a rule-based symptom checker, low-bandwidth mode, an installable PWA and the admin console are all implemented and verified.

---

## Quick start

Requirements: **Node.js 18+** (Node 24 recommended) and npm. No database server needed — SQLite is a local file.

There is **one `package.json` at the project root** — the API and React client are not separate installations.

```powershell
# 1. Install every dependency once
npm install

# 2. (Optional) create a single .env — defaults work out of the box locally
copy .env.example .env

# 3. Load demo data (admin, doctors, patients, sample appointments)
npm run seed

# 4. Development: API on 5000, Vite on 5173 (proxies /api to the API)
npm run dev
```

- Frontend: <http://localhost:5173>
- API health check: <http://localhost:5000/health>

If npm 11 blocks install scripts for native packages, allow them once from the root with
`npm approve-scripts --allow-scripts-pending`.

### Deploy as one service

The same root produces a **single Node process** that serves both the API and the built React app:

```powershell
npm install
npm run build
npm start
```

- Set `PORT` (most platforms inject it) and a strong `JWT_SECRET`.
- Open the single deployed URL: the UI, `/health`, `/api/*`, deep links and PWA files all come from that one port.
- Mount a persistent volume at `server/data` for SQLite and `server/uploads` for reports; without it, seeded data and uploads are lost on redeploy.
- No `CLIENT_URL`/CORS tuning is needed — the browser calls the same origin.

### Useful commands

| Command | What it does |
|---|---|
| `npm install` | Installs all API + client dependencies in one root |
| `npm run dev` | Runs server + client with hot reload (Vite proxies `/api`) |
| `npm run seed` | Seeds demo data into an empty database |
| `npm run seed:reset` | Clears and re-seeds the database |
| `npm run build` | Builds the client into `/dist` |
| `npm start` | Serves `/dist` **and** the API from one Express process |

---

## Demo login credentials

Every demo account uses the password **`Demo@123`**.

| Role | Phone / Email | Notes |
|---|---|---|
| Admin | `9000000000` / `admin@gramacare.in` | Full admin console access |
| Doctor | `9000000001` / `ananya@gramacare.in` | General Physician, approved |
| Doctor | `9000000002` … `9000000005` | Pediatrics, Gynecology, Dermatology, Cardiology |
| Doctor | `9000000006` | Pending approval (admin review demo) |
| Patient | `9000000101` / `ramesh@example.com` | Has a confirmed appointment |
| Patient | `9000000102`, `9000000103` | Completed and pending appointments |

The login page also has one-tap demo buttons for admin, doctor and patient.

### Suggested Phase 2 demo flow

1. Log in as patient `9000000101` → **Find Doctors** → filter by specialization or language.
2. Choose **Book consultation** → pick a date and a free 30-minute slot → confirm.
3. Log in as doctor `9000000001` → **My Appointments** → accept the new pending request.
4. Open **Availability** to add or change consultation hours; the slot grid updates immediately.

### Suggested Phase 3 demo flow

1. Log in as patient `9000000101` → **Reports** → upload a PDF/JPG/PNG (up to 5 MB); optionally link it to an appointment.
2. Open **My Appointments** → **Join video call** on the confirmed demo appointment. The Jitsi room opens with the patient's reports in the sidebar and a camera-off option for slow connections.
3. Log in as doctor `9000000001` → **Prescriptions** → **Write prescription** for the confirmed appointment; add diagnosis, medicines, advice and a follow-up date.
4. The consultation is marked complete automatically. Download the generated PDF, or switch back to the patient account to see it in **Prescriptions**.

### Suggested Phase 4 demo flow

1. Open **Symptom checker** from the patient navigation (or the landing page) without logging in → choose symptoms such as *Fever* and *Cough* → **Check my symptoms**. The result explains what to do next, possible causes, self-care tips and the suggested doctor type.
2. Follow **Find a doctor** — the suggested specialization is applied as the filter automatically.
3. Try a red flag such as *Difficulty breathing* → the result becomes an emergency with a direct **Call 108 now** button.
4. Tap the **Low data mode** button in the header: animations and shadows switch off, fonts become system fonts, and video rooms start with the camera off. The choice survives a page reload.
5. Switch the language selector to **हिन्दी** or **తెలుగు** — the symptom checker, results and tips translate immediately, and the browser tab language updates.
6. On a phone, use the browser's **Add to Home screen** option: the app opens full-screen with an icon and shows a friendly offline page when the connection drops. Health data is never cached offline.

### Suggested Phase 5 demo flow

1. Log in as admin `9000000000` → **Admin Panel** → review the pending application from **Dr. Kavya Sharma** (ENT) and tap **Approve doctor**.
2. The queue clears, the approved-doctor count increases, and Dr. Kavya now appears in the public **Find Doctors** list. **Revoke approval** puts her back in the queue.
3. Open the **Users** tab → deactivate and reactivate a patient account. Deactivated accounts can no longer log in; the admin cannot deactivate their own account.
4. Visit **Help** from the footer for the public guide, FAQ, language tips and emergency instructions.

---

## Tech stack

- **Frontend:** React 18, Vite 6, Tailwind CSS 3, React Router 7, i18next, Axios, Lucide icons
- **Backend:** Node.js + Express 4
- **Database:** SQLite via `better-sqlite3` (WAL mode, foreign keys, zero configuration)
- **Auth:** bcryptjs password hashing + signed JWT with role-based middleware
- **Meetings & files:** Jitsi Meet public rooms, Multer uploads (PDF/JPG/PNG, 5 MB limit), pdfKit-generated prescriptions
- **Guidance & offline:** transparent rule-based symptom triage, low-bandwidth mode, installable PWA with an offline app shell
- **Administration:** role-guarded console for doctor approvals, account control and live platform statistics
- **Delivery:** one root, one `npm start`: Express serves the built client and the API on the same port; route-level code splitting keeps slow connections light

---

## Project structure

```
.
├── client/                     # Vite app root (not a separate npm package)
│   ├── postcss.config.mjs      # Tailwind + autoprefixer (root-aware config path)
│   ├── public/                 # PWA manifest, service worker, icons, offline page
│   └── src/
│       ├── components/         # Layout, EmergencyButton, ProtectedRoute, UI primitives
│       ├── context/            # AuthContext, BandwidthContext (low-data preference)
│       ├── hooks/              # useFetch, useDebouncedValue, useOnlineStatus
│       ├── i18n/locales/       # en.json, hi.json, te.json — add more here
│       ├── lib/                # Axios + JWT interceptor, date/file helpers, protected downloads
│       ├── pages/              # Landing, auth, Dashboard, Doctors, Booking, Appointments, Availability, Reports, Prescriptions, VideoRoom, SymptomChecker, AdminPanel, Help, 404
│       ├── App.jsx             # Lazy-loaded routes and role guards
│       └── main.jsx            # Providers + production service-worker registration
├── server/                     # Express API (not a separate npm package)
│   ├── uploads/                # Local report storage
│   └── src/
│       ├── config.js           # Environment configuration with dev defaults
│       ├── app.js / index.js   # Express app, API routes + built-client serving
│       ├── controllers/        # Request handlers
│       ├── data/               # Symptom rules (editable triage logic)
│       ├── db/                 # SQLite connection + schema + seed script
│       ├── middleware/         # authenticate, authorize, validation, Multer uploads, error handling
│       ├── routes/             # /api route modules
│       └── utils/              # Response envelope and validators
├── dist/                       # Production build, served by `npm start` (generated)
├── package.json                # The only package.json — all dependencies + scripts
├── vite.config.mjs             # Vite root = client, output = dist, dev proxy = /api
├── tailwind.config.mjs         # Root-relative content globs
├── .env.example                # Copy to .env at the root
└── README.md
```

---

## API design

All endpoints are under `/api`. Responses use a consistent envelope:

```json
{ "success": true, "message": "OK", "data": { } }
{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "Please check the highlighted fields", "details": [{ "field": "phone", "message": "..." }] } }
```

### Available now (Phases 1–5)

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/health` | Public | Service health |
| POST | `/api/auth/register` | Public | Patient or doctor registration (doctors start unapproved) |
| POST | `/api/auth/login` | Public | Login by phone or email; returns JWT + user |
| GET | `/api/auth/me` | Bearer token | Current user profile |
| GET | `/api/doctors` | Public | Approved doctors; `?specialization=`, `?language=`, `?search=` filters |
| GET | `/api/doctors/specializations` | Public | Specialization list for filters |
| GET | `/api/doctors/:id` | Public | Doctor profile + weekly availability |
| GET | `/api/doctors/:id/slots?date=YYYY-MM-DD` | Public | 30-minute slots with availability flags |
| GET | `/api/doctors/me/availability` | Doctor | Doctor's own weekly slots |
| PUT | `/api/doctors/me/availability` | Doctor | Replace weekly slots (validated, atomic) |
| POST | `/api/appointments` | Patient | Book a slot (`doctorId`, `date`, `timeSlot`, `notes`) |
| GET | `/api/appointments?status=` | Patient/Doctor | Role-scoped appointment list |
| GET | `/api/appointments/:id` | Owner/Admin | Appointment detail |
| PATCH | `/api/appointments/:id/status` | Patient/Doctor | Confirm, decline, complete or cancel with transition rules |
| GET | `/api/appointments/:id/room` | Patient/Doctor | Jitsi room name, participants and the patient's reports |
| POST | `/api/reports` | Patient | Multipart upload (`report`, optional `description`, `appointmentId`) |
| GET | `/api/reports` | Patient/Doctor | Own reports / reports of consulted patients |
| GET | `/api/reports/:id` | Owner/Doctor | Report metadata |
| GET | `/api/reports/:id/file` | Owner/Doctor | Streams the protected file with authorization |
| DELETE | `/api/reports/:id` | Patient | Deletes the report and its file |
| POST | `/api/prescriptions` | Doctor | Create from a confirmed appointment; completes the consultation |
| GET | `/api/prescriptions` | Patient/Doctor | Role-scoped prescription list |
| GET | `/api/prescriptions/:id` | Owner/Doctor | Prescription details |
| PUT | `/api/prescriptions/:id` | Doctor | Edit diagnosis, medicines, advice and follow-up |
| GET | `/api/prescriptions/:id/pdf` | Owner/Doctor | Generates a printable PDF prescription |
| GET | `/api/symptom-check/catalog` | Public | Symptom, warning-sign and severity codes for the UI |
| POST | `/api/symptom-check/check` | Public | Rule-based triage result (level, possible causes, self-care, suggested doctor) |
| GET | `/api/stats` | Public | Real platform counts for the landing page |
| GET | `/api/admin/stats` | Admin | Users, doctors, appointments, reports and prescriptions breakdown |
| GET | `/api/admin/doctors?status=` | Admin | Doctor queue (`pending`, `approved` or `all`) with account details |
| PATCH | `/api/admin/doctors/:id/approval` | Admin | Approve or revoke a doctor; public listing updates immediately |
| GET | `/api/admin/users?role=` | Admin | User directory (never includes password hashes) |
| PATCH | `/api/admin/users/:id/active` | Admin | Deactivate or reactivate an account |

Booking is protected against double-booking in two ways: a pre-check and a SQLite partial unique index on `(doctor_id, date, time_slot)` for non-cancelled appointments. Slots outside the doctor's published availability or in the past are rejected. Reports and prescriptions are authorized per user and never exposed as public static files.

The symptom checker is deliberately rule-based and transparent: the rules live in `server/src/data/symptomRules.js`, results use stable codes that the three locale files translate, and an emergency warning sign always takes priority. It gives guidance, never a diagnosis — the UI repeats this disclaimer with every result.

Rate limiting (20 requests / 15 min) protects the auth endpoints. Public registration can never create an admin account. Admin endpoints are guarded by both JWT authentication and a role check; an admin cannot deactivate their own account, and at least one active admin must always remain.

### Verification

| Check | Result |
|---|---|
| API smoke tests (auth, doctors, booking, reports, prescriptions, triage, admin) | All passed |
| Headless Chrome tests (all five phases, including real uploads and approvals) | All passed |
| Production build (`npm run build`) | Passes with no chunk-size warning |
| Single service (`npm start` on one `PORT`) | Verified: `/`, deep SPA routes, `/api/*`, `/health` and PWA assets on the same port |
| Browser check against the single port | Landing stats load same-origin; no runtime exceptions |
| Translation key parity (en / hi / te) | 470 keys in each locale |

---

## Accessibility & rural-friendly design

- 16px minimum text, large 48px+ touch targets, labelled inputs and keyboard-visible focus rings
- High-contrast teal/green healthcare palette with simple wording
- Emergency **108** button on every page with ambulance call link and hospital guidance
- English, Hindi and Telugu UI via JSON locale files (switcher in the navbar); the page title and document language follow the selection
- Mobile-first responsive layout
- **Low data mode** toggle in the header: disables animations, blur and heavy shadows, uses system fonts and starts video calls with the camera off
- Visible offline banner when the connection drops; installable PWA with an offline page in all three languages. The service worker caches only the app shell — never health data or API responses.
- Skip-to-content link, semantic landmarks and translateable button labels for keyboard and screen-reader users
- Route-level code splitting keeps the initial JavaScript bundle small (about 137 kB gzipped)

---

## Phase roadmap

| Phase | Scope | Status |
|---|---|---|
| 1 | Setup, database, authentication, app shell | ✅ Complete |
| 2 | Doctor listing, availability, appointment booking | ✅ Complete |
| 3 | Jitsi video, reports upload, digital prescriptions | ✅ Complete |
| 4 | Symptom checker, low-bandwidth mode, multilingual polish, PWA | ✅ Complete |
| 5 | Admin panel, UI polish, testing, final README | ✅ Complete |
