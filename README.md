# ReadyNestCorp Corporate App

A full-stack corporate website and internal workforce operations platform built with **Spring Boot (Java 25)**, **React + Vite + Tailwind CSS + Motion**, and **PostgreSQL** (with **H2** for automated tests).

---

## Features

### Public Website
- **Pages**: Home, About, Services, Careers, Contact, Login, and Create Employee Account.
- **Non-blocking Availability**: Pages render immediately without waiting on the backend; a background health ping (`/api/health`) retries for up to 4 minutes, and login retries on network/502/503 errors (never on invalid credentials).
- **Navigation & Motion**: macOS-style top dock with icon magnification and gliding pill on desktop, mobile bottom bar, frosted glass surfaces with solid fallback, dark mode, reduced-motion support, and touch-safe interactions.

### Authentication & Role Security
- **Roles**: `ADMIN`, `MANAGER`, `EMPLOYEE`.
- **Security**: BCrypt password hashing (min 8 chars), stateless JWT with `JWT_SECRET` (no default), session invalidation on password change (`tokenVersion`), login rate limiting, and blocked access for deactivated or unapproved users.
- **Bootstrap & Onboarding**: Initial admin created from `ADMIN_EMAIL` and `ADMIN_PASSWORD`. Public "Create account" creates `PENDING` `EMPLOYEE` accounts requiring `ADMIN` or `MANAGER` approval.

### Company Operations
- **Teams & Projects**: Admins manage all teams and projects; Managers manage only their own teams and projects; Employees view assigned teams and projects.
- **Attendance**: Daily check-in and check-out once per day using server time (`Asia/Kolkata`) with history.
- **Leave Management**: Leave requests with type, dates, and reason. Past and overlapping dates are blocked. Managers decide only for their team members; Admins decide for all; nobody can approve their own leave.

### Forms & Hiring
- **Contact Form**: Public, validated, and rate-limited (`POST /api/public/contact`).
- **Careers & Google-Verified Apply**: Admins create and close job openings. Candidates verify their email via Google Identity Services (`Continue with Google`), verified on the server (signature, issuer, audience, expiry, `email_verified`), and submit an `https://` resume link. One application per email per job, granting no portal account or JWT.
- **Admin Panels**: Dedicated **Enquiries** and **Careers** tabs for status management.

---

## Local Development

### Prerequisites
- Java 25 (`C:\Program Files\Java\jdk-25.0.2` or on `PATH`)
- Node.js 20+ & npm
- PostgreSQL (for local run; H2 is used automatically for tests)

### 1. Environment Variables
Copy `.env.example` to `.env` and fill in your values:
- `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD`
- `JWT_SECRET` (at least 32 bytes / 256 bits)
- `ADMIN_EMAIL`, `ADMIN_PASSWORD` (min 8 chars)
- `GOOGLE_CLIENT_ID`, `VITE_GOOGLE_CLIENT_ID`

### Quick Start (Windows)
Run `run-app.bat` from the repository root after creating `.env`. It loads `.env`, installs `frontend/node_modules` if needed, and starts both the Spring Boot backend and Vite frontend in separate windows.

### 2. Backend
```bash
cd backend
./mvnw spring-boot:run
```

Run all backend tests (H2 in-memory database):
```bash
cd backend
./mvnw test
```

### 3. Frontend
```bash
cd frontend
npm install
npm run dev
```

Production build:
```bash
cd frontend
npm run build
```

---

## Deployment
- **Backend**: Build with `backend/Dockerfile` (`eclipse-temurin:25-jdk` -> `25-jre`).
- **Frontend**: Deploy `frontend/` to Vercel with `frontend/vercel.json` SPA rewrites and `VITE_API_BASE_URL` / `VITE_GOOGLE_CLIENT_ID`.

