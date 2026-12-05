# CareerBridge

> **University Internship Management & AI Recruitment Platform**

[![NestJS](https://img.shields.io/badge/NestJS-11-E0234E?logo=nestjs&logoColor=white)](https://nestjs.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Prisma_7-4169E1?logo=postgresql&logoColor=white)](https://www.prisma.io/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Socket.IO](https://img.shields.io/badge/Realtime-Socket.IO-010101?logo=socketdotio&logoColor=white)](https://socket.io/)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)](https://www.docker.com/)
[![Swagger](https://img.shields.io/badge/OpenAPI-Swagger_UI-85EA2D?logo=swagger&logoColor=black)](https://careerbridge.47-131-72-190.sslip.io/api/docs)

**CareerBridge** is a full-stack university internship and recruitment platform connecting **Students**, **Companies**, **Lecturers**, and **University Admins** across the entire internship lifecycle — from job discovery, skill matching, and AI-assisted CV screening to interviews, offers, supervision, weekly progress reports, and dual-party evaluations.

- **Timeline:** Jul 2026 – Dec 2026 | **Team Size:** 2
- **Live App (Frontend):** `<YOUR_VERCEL_FRONTEND_URL>`
- **Interactive API Docs (Swagger UI):** https://careerbridge.47-131-72-190.sslip.io/api/docs
- **Backend Base URL:** https://careerbridge.47-131-72-190.sslip.io/api/v1
- **Demo Accounts Guide:** [SEED_ACCOUNTS.md](./SEED_ACCOUNTS.md)

---

## System Architecture

```mermaid
flowchart LR
    Client["React 19 SPA<br/>(Vercel)"] -->|HTTPS| Nginx["Nginx Reverse Proxy<br/>(HTTPS / TLS)"]
    Nginx -->|Proxy :3002 + WS| API["NestJS API & Socket.IO<br/>(Docker on AWS EC2)"]

    API --> DB[("PostgreSQL<br/>Prisma ORM: 38 Models, 27 Enums")]
    API --> Storage["Supabase Storage<br/>(Pre-signed Upload/Download)"]
    API --> Gemini["Google Gemini API<br/>(Internship Recommendations)"]
    API --> Mail["SMTP / Nodemailer<br/>(Verification & Recruitment Emails)"]

    Worker["On-Premise AI CV Worker<br/>(Ollama / OpenAI-compatible)"] <-->|"Poll Jobs & Submit Scores<br/>(X-Worker-Token)"| API
    Worker -.->|"Temporary Signed CV URL"| Storage
```

---

## Key Engineering Highlights

### 1. Database Design & Workflow Integrity
- Designed a relational PostgreSQL schema with **38 Prisma models** and **27 enums**, tuned with **61 indexes** and **6 unique constraints** (`@@index` / `@@unique`).
- Enforces end-to-end state transitions across company verification, internship moderation, applications (`interview -> offer -> accept/decline`), single-active-placement constraints, lecturer supervisions, weekly reports, and dual evaluations.

### 2. Authentication, Security & Granular RBAC
- **JWT + Refresh-Token Rotation:** Short-lived Bearer access tokens paired with HTTP-only `refresh_token` cookies rotated and revoked inside database transactions.
- **Account Security:** `bcrypt` password hashing, email verification, password reset flows, `helmet` security headers, strict `ValidationPipe` (`whitelist`, `forbidNonWhitelisted`), and `@nestjs/throttler` rate limiting.
- **4-Role RBAC + Sub-Admin Permissions:** Supports `STUDENT`, `COMPANY`, `LECTURER`, and `ADMIN` (Super Admin + scoped sub-admin permissions: `DASHBOARD`, `COMPANIES`, `INTERNSHIPS`, `PLACEMENTS`, `SEMESTERS`, `SUPPORT`) with system `AuditLog` tracking.

### 3. Hybrid AI Pipeline (Cloud + On-Premise Privacy)
- **AI Internship Recommendations (`Backend/src/recommendations`):** Combines deterministic weighted skill/profile scoring with **Google Gemini API** (`@google/genai`) explanations, DB-backed caching, and automatic deterministic fallback on provider timeout/failure.
- **On-Premise AI CV Scanner Worker (`ai-worker-client/`):** Company-hosted worker daemon authenticating via `X-Worker-Token` (`AiWorkerAuthGuard`). Atomically polls CV screening jobs, downloads CVs via short-lived Supabase signed URLs, sanitizes extracted PDF/DOCX text against prompt injection, runs inference via **Ollama** or **OpenAI-compatible** providers, and immediately deletes temporary CV files.

### 4. Real-Time Messaging & Cloud Storage
- **WebSockets (`RealtimeGateway`):** Authenticated Socket.IO `/realtime` namespace delivering instant in-app notifications and multi-party conversation messages (`ChatModule`).
- **Cloud File Handling:** Direct client-to-Supabase Storage uploads and authorized temporary download links via pre-signed URLs (10 MB limit).

### 5. OpenAPI / Swagger Documentation
- Auto-generated OpenAPI 3.0 specification via `@nestjs/swagger` + CLI plugin, publicly accessible at [`/api/docs`](https://careerbridge.47-131-72-190.sslip.io/api/docs) covering **162 endpoints across 24 domain tags** with JWT Bearer, `X-Worker-Token`, and Cookie auth schemes.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Backend** | NestJS 11, TypeScript, Prisma ORM 7, PostgreSQL, Socket.IO, `@nestjs/swagger`, `@nestjs/throttler`, Helmet, bcrypt, Nodemailer |
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS v4, React Router 7, Axios, Recharts, Socket.IO Client |
| **AI & Storage** | Google Gemini API (`@google/genai`), On-Premise AI Worker (Ollama / OpenAI-compatible, `pdf-parse`, `mammoth`), Supabase Storage |
| **DevOps & CI/CD** | Docker & Docker Compose, Nginx (HTTPS/TLS reverse proxy), AWS EC2 (Ubuntu), GitHub Actions (SSH CI/CD), Vercel |

---

## Repository Structure

```text
CareerBridge/
├── Backend/                 # NestJS 11 REST & Socket.IO API + Prisma 7 schema & migrations
│   ├── prisma/              # PostgreSQL schema (38 models, 27 enums) & seed scripts
│   └── src/                 # 26 feature modules + Swagger setup & RBAC guards
├── Frontend/                # React 19 + TypeScript + Vite 4-role portal
├── ai-worker-client/        # Standalone on-premise AI CV Scanner Worker CLI & Docker image
├── ops/                     # Production EC2 deploy script & Nginx reverse-proxy config
├── .github/workflows/       # GitHub Actions SSH CI/CD pipeline (deploy.yml)
└── SEED_ACCOUNTS.md         # Curated demo accounts across all roles & workflows
```

---

## Quick Start (Local Development)

### Prerequisites
- **Node.js 22+** and npm
- **PostgreSQL 15+**
- **Supabase Storage** bucket (for CV/document uploads)
- Optional: **Gemini API key** (cloud recommendations) and **Ollama** (on-premise CV screening)

### 1. Backend API
```bash
cd Backend
cp .env.example .env         # Configure DATABASE_URL, JWT_SECRET, SMTP, Supabase, etc.
npm install
npx prisma generate
npx prisma migrate deploy
npm run start:dev            # API: http://localhost:3000/api/v1 | Swagger: http://localhost:3000/api/docs
```

### 2. Frontend Portal
```bash
cd Frontend
cp .env.example .env         # Set VITE_API_URL=http://localhost:3000/api/v1
npm install
npm run dev                  # App: http://localhost:5173
```

### 3. On-Premise AI CV Worker (Optional)
```bash
cd ai-worker-client
cp .env.example .env         # Set BACKEND_URL, WORKER_TOKEN, AI_PROVIDER (mock | ollama | openai-compatible)
npm install
npm run dev
```

---

## Testing & Verification

```bash
# Backend unit tests & production build
cd Backend
npm test
npm run build

# AI Worker security (prompt-injection sanitizer) & stress tests
cd ../ai-worker-client
npm run test:security
npm test
```

---

## Deployment Architecture
- **Backend (AWS EC2 Ubuntu):** Packaged with multi-stage Node 22 Alpine [Dockerfile](./Backend/Dockerfile) and [docker-compose.yml](./Backend/docker-compose.yml) (bound to `127.0.0.1:3002:3000`), fronted by [Nginx](./ops/nginx_config) with HTTPS/TLS termination.
- **CI/CD:** Pushing changes in `Backend/` or `ai-worker-client/` to `main` triggers [deploy.yml](./.github/workflows/deploy.yml) via SSH to pull, rebuild containers, and prune stale Docker images automatically.
- **Frontend:** Hosted on Vercel as a React SPA communicating with the EC2 API over HTTPS.

---

## Demo Credentials

See [SEED_ACCOUNTS.md](./SEED_ACCOUNTS.md) for full scenarios. Quick login accounts (shared password: `Seed@123456`):

| Role | Email | Focus Scenario |
|---|---|---|
| `STUDENT` | `pson4282@gmail.com` | AI job matching, CV upload, applications, weekly reports |
| `COMPANY` | `fpt.software@fpt.com` | Internship posting, AI CV scan review, interviews & offers |
| `LECTURER` | `lecturer.cse@careerbridge.edu.vn` | Supervised students, weekly report reviews, evaluations |
| `ADMIN` | `admin@careerbridge.edu.vn` | Super Admin dashboard, user/sub-admin RBAC, audit logs |
