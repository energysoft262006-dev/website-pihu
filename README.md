# ClinicCare — Digital Clinic Management

**Digitising Clinic Operations & Communication**  
*A Design Thinking Approach for Efficient Record Management & Patient Experience*

ClinicCare is a full-stack healthcare operations prototype built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, and **Supabase** (PostgreSQL, Authentication, Private Storage, and Row Level Security).

> **Academic Prototype Notice:** This application is a college demonstration prototype using fictional sample data only. Do not store real patient medical records without independent security, privacy, and regulatory compliance review.

---

## Technology Stack

- **Frontend:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Lucide Icons
- **Backend & Database:** Supabase PostgreSQL, Supabase Auth (`@supabase/ssr`), Supabase Private Storage, Next.js Server Route Handlers
- **AI Assistant:** ClinicAssist AI (`/api/chat`) with medical-safety guardrails, live database context, and built-in rule-based fallback
- **Deployment Target:** GitHub → Vercel + Supabase

## Core Features

1. **Role-Based Authentication & Middleware (`/login`, `/register`, `src/middleware.ts`)**
   - Separate **Receptionist** and **Patient** portals enforced by both Next.js middleware and PostgreSQL Row Level Security (RLS).
2. **Receptionist Dashboard (`/receptionist`)**
   - Live overview metrics (total patients, today's visits, pending queue, completed visits, available doctors)
   - Patient registration, editing, search (by name, `CC-XXXX` ID, or phone), profile modal, and clinical visit records
   - Doctor assignment with specialty filtering and **database-enforced double-booking prevention**
   - Appointment status management (`Scheduled`, `Waiting`, `In Consultation`, `Completed`, `Cancelled`)
   - Digital prescription upload (PDF/image to private Supabase Storage) + structured medicine list
3. **Patient Dashboard (`/patient`)**
   - Welcome header with Patient ID, allergies, and unread notification badge
   - Next appointment details and assigned doctor contact/timings
   - Recorded medicine list & dosage schedule
   - Prescription history with short-lived signed URLs for secure file viewing
   - In-app notifications & mark-as-read controls
4. **Doctor Directory (`/doctors`)**
   - Searchable and specialty-filterable directory with timings, room numbers, fees, and next available slots
5. **ClinicAssist AI (`src/components/ClinicAssistWidget.tsx`, `src/app/api/chat/route.ts`)**
   - Answers clinic timings, doctor availability, fees, registration guidance, and signed-in patient appointment/medicine queries
   - Enforces strict medical safety: refuses diagnosis, refuses prescribing, and never sends private patient data to external AI APIs

---

## Folder Structure

```text
website pihu/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── auth/register-patient/route.ts
│   │   │   ├── chat/route.ts
│   │   │   └── prescriptions/
│   │   │       ├── upload/route.ts
│   │   │       └── [id]/document/route.ts
│   │   ├── doctors/page.tsx
│   │   ├── login/page.tsx
│   │   ├── patient/page.tsx
│   │   ├── receptionist/page.tsx
│   │   ├── register/page.tsx
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── components/
│   │   ├── ui/primitives.tsx
│   │   ├── ClinicAssistWidget.tsx
│   │   ├── DoctorDirectoryClient.tsx
│   │   ├── Navbar.tsx
│   │   ├── PatientDashboardClient.tsx
│   │   ├── ReceptionistDashboardClient.tsx
│   │   └── SetupNotice.tsx
│   ├── lib/
│   │   ├── supabase/
│   │   │   ├── client.ts
│   │   │   ├── env.ts
│   │   │   └── server.ts
│   │   ├── auth.ts
│   │   └── utils.ts
│   ├── types/clinic.ts
│   └── middleware.ts
├── supabase/
│   ├── migrations/
│   │   ├── 001_initial_schema.sql
│   │   └── 002_rls_policies.sql
│   └── seed.sql
├── .env.example
└── package.json
```

---

## Local Setup & Database Configuration

### 1. Install Dependencies
```bash
npm install
```

### 2. Create & Seed Supabase Database
1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** in your Supabase Dashboard and run these files in order:
   1. `supabase/migrations/001_initial_schema.sql`
   2. `supabase/migrations/002_rls_policies.sql`
   3. `supabase/seed.sql`
3. Create a **Receptionist** demo account:
   - In Supabase **Authentication → Users → Add user**, create a user (e.g. `reception@cliniccare.example`).
   - Run this SQL in **SQL Editor** to assign the `receptionist` role:
     ```sql
     update public.profiles
     set role = 'receptionist', full_name = 'Clinic Reception Desk'
     where email = 'reception@cliniccare.example';
     ```
4. Patients can self-register directly from `/register`.

### 3. Configure Environment Variables
Copy `.env.example` to `.env.local` and fill in your Supabase keys from **Project Settings → API**:
```bash
cp .env.example .env.local
```

### 4. Run Locally
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000).

### 5. Production Build Check
```bash
npm run build
npm run start
```

---

## Deploying to GitHub → Vercel → Supabase

1. Push this folder to a GitHub repository (`.env.local` is ignored by `.gitignore`).
2. Import the repository into [vercel.com](https://vercel.com).
3. If this folder is inside a parent repo, set Vercel's **Root Directory** to `website pihu` (or push this folder as its own repo root).
4. Add the environment variables from `.env.example` in **Vercel → Project Settings → Environment Variables**.
5. In **Supabase → Authentication → URL Configuration**, add your Vercel production URL (`https://your-app.vercel.app/**`) to **Redirect URLs**.
6. Deploy — the live public site works independently of your local computer.
