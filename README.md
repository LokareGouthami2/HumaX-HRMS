# HumaX HRMS

**Tagline:** *Empowering People. Simplifying Work.*  
**Developer:** Gouthami Lokare (Freelance Software Developer)  
**Category:** Workforce Management & Business Automation  
**Project Type:** AI-assisted freelance software product demonstration

> **Fictional Demonstration Notice:**  
> All company and employee data in this repository represents **Nexora Digital Technologies Pvt. Ltd.**, a fictional startup created strictly for demonstration purposes. Nexora is not a real paying client, and all salaries, payslips, emails (`@nexora.example`), and analytics are synthetic.

---

## Product Overview

HumaX HRMS replaces fragmented spreadsheets, messaging-app leave requests, manual payroll formulas, and scattered folders with a unified full-stack digital HR workspace. It supports the entire employee lifecycle with server-side Role-Based Access Control (RBAC), database transactions, and rule-based workforce analytics—without requiring any paid APIs or external cloud databases.

## Fictional Nexora Business Case

Nexora expanded from 5 employees in March 2023 to **48 employees across 6 departments** (`EXEC: 3`, `ENG: 23`, `HR: 4`, `PROD: 6`, `SALES: 7`, `FIN: 5`). HumaX centralizes:
- Employee directory, 9-tab profiles, and interactive reporting org chart
- IST (`Asia/Kolkata`) attendance check-in/check-out, late detection (>9:15 AM), and regularization
- Transactional leave requests, overlap/balance validation, and reporting-manager approvals
- Recruitment ATS with 5 active openings, 35 fictional candidates, Kanban pipeline, rule-based skill matching, and 1-click hire-to-employee conversion
- Structured 11-step onboarding checklists and soft-deactivation offboarding
- Illustrative monthly payroll calculations (50% Basic, 20% HRA, 25% Special, 5% Other; 5% illustrative deduction + unpaid leave deduction) and printable payslips
- Performance goals/reviews, asset inventory, HR helpdesk tickets, announcements, company calendar, and HumaX Copilot

## Technology Stack

- **Frontend:** React 18.3.1, Vite 5.4.11, React Router 6.28.0, Recharts 2.15.0, Lucide React 0.468.0, custom CSS theme system (Dark & Light modes, zero Tailwind)
- **Backend:** Node.js v20.20.0, Express 4.21.2, Zod 3.24.1, Helmet, CORS, Express Rate Limit
- **Database & ORM:** SQLite + Prisma 5.22.0
- **Auth & Security:** JWT (`jsonwebtoken`), `bcryptjs`, HTTP-only cookies + Bearer header support, server-side RBAC, audit logging
- **Intelligent Assistant:** Rule-based DB analytics by default + optional `GEMINI_API_KEY` backend integration

## Architecture Diagram

```
[ React + Vite Client (localhost:5173) ]
               |  REST / JSON + HTTP-only JWT Cookie
               v
[ Express API Server (localhost:5000) ]
   |-- Auth & RBAC Middleware (auth.js)
   |-- Zod Input Validation & Error Handler
   |-- Business Routes (employees, attendance, leave, recruitment, payroll, copilot...)
               |  Prisma ORM (prisma/schema.prisma)
               v
[ SQLite Database (server/prisma/dev.db) ]
```

## Quick Local Installation & Run

```powershell
# 1. Install all dependencies
npm run install:all

# 2. Initialize Prisma, run SQLite migration, and seed 48 Nexora employees
npm run db:init

# 3. Start both backend (5000) and frontend (5173) in one command
npm run dev
```

Open `http://localhost:5173` in your browser. See [docs/LOCAL_SETUP.md](docs/LOCAL_SETUP.md) for detailed beginner PowerShell steps.

## Demo Login Accounts (Fictional Data Only)

On `/login`, click any of the four one-click demo buttons, or sign in manually with password `Nexora@2026`:

| Role | Name | Email | Scope |
|---|---|---|---|
| `SUPER_ADMIN` | Arjun Mehta (CEO) | `arjun.mehta@nexora.example` | Company-wide KPIs, payroll, settings, audit logs |
| `HR_MANAGER` | Priya Sharma | `priya.sharma@nexora.example` | Employee CRUD, attendance, leave, ATS, payroll, helpdesk |
| `DEPARTMENT_MANAGER` | Aditya Kumar | `aditya.kumar@nexora.example` | Engineering team dashboard, approvals, goals (no team salaries) |
| `EMPLOYEE` | Neha Patel | `neha.patel@nexora.example` | Self check-in/out, leave, own payslips, goals, tickets |

## Testing

```powershell
npm test
```

See [docs/TEST_REPORT.md](docs/TEST_REPORT.md) for executed tests and results.

## Folder Structure

```
HumaX-HRMS/
├── client/          # React + Vite frontend
├── server/          # Express + Prisma + SQLite backend & tests
├── docs/            # Setup, GitHub, Beginner Explanation, Demo & Interview guides
├── package.json     # Root monorepo scripts
├── TASKS.md         # Phase-by-phase build tracker
└── README.md
```

## Security & Limitations

- Illustrative payroll calculations are for demonstration only and do not implement Indian statutory PF/ESI/TDS compliance.
- Public demo buttons authenticate synthetic demo accounts only; never use demo mode with real production employee records.
- SQLite is ideal for local demos and small single-node deployments; PostgreSQL is recommended for multi-instance cloud scaling.

## Capturing Real Screenshots for Your Portfolio

1. Start the app with `npm run dev` and open `http://localhost:5173`.
2. Capture the Landing Page (`/`), Login Page (`/login`), CEO Dashboard (`/dashboard` as Arjun Mehta), Org Chart (`/org-chart`), Kanban ATS (`/recruitment`), and Printable Payslip (`/payroll`).
3. On Windows, press `Win + Shift + S` to capture clean PNG screenshots and place them in a `docs/screenshots/` folder.
