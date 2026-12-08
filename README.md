<div align="center">
  <img src="docs/screenshots/hero.jpg" alt="HumaX HRMS — Ananta Bodha Tech" width="100%" />

  <h1>HumaX HRMS</h1>
  <p><strong>Empowering People. Simplifying Work.</strong></p>
  <p>A full-stack workforce management and HR automation platform built by Gouthami Lokare at Ananta Bodha Tech.</p>

  <p>
    <a href="https://humax-hrms.onrender.com/"><img alt="Live demo" src="https://img.shields.io/badge/Live%20Demo-Explore%20HumaX-2563eb?style=for-the-badge"></a>
    <img alt="Demo data only" src="https://img.shields.io/badge/Data-Fictional%20Demo-eab308?style=for-the-badge">
    <img alt="12 acceptance test suites passed locally" src="https://img.shields.io/badge/Tests-12%20Passed-16a34a?style=for-the-badge">
  </p>
</div>

---

## 🚀 About the Project

HumaX HRMS brings employee management, attendance, leave approvals, recruitment, payroll and workforce analytics into one unified workspace. It is designed as a customizable software product demonstration for startups and growing businesses that want to replace scattered spreadsheets, manual processes and disconnected HR tools.

The application was built as an AI-assisted freelance portfolio project by **Gouthami Lokare at Ananta Bodha Tech**, with a React frontend, an Express REST API, Prisma ORM and SQLite. It is deployed as a full-stack web service on Render.

**[Launch the live application →](https://humax-hrms.onrender.com/)**

> [!IMPORTANT]
> Nexora Digital Technologies Pvt. Ltd. is a fictional company created exclusively for this demonstration. The 48 employees, 6 departments, 5 open jobs, 35 candidates, salaries, attendance and other records are synthetic. This is not a live client deployment or a statutory payroll system.

## 🖼️ Product walkthrough

Screenshots below were captured from the deployed HumaX application, not generated UI mockups.

### Product overview
![Live HumaX landing page](docs/screenshots/landing.jpg)

### Secure role-based access
![HumaX demo login page](docs/screenshots/login.jpg)

### Executive dashboard
![CEO dashboard with workforce analytics](docs/screenshots/dashboard.jpg)

### Recruitment & applicant tracking
![Recruitment ATS Kanban board](docs/screenshots/recruitment.jpg)

### HumaX Copilot
![Copilot with real rule-based database results](docs/screenshots/copilot.jpg)

## ✨ Key features

| Module | What it does |
|---|---|
| Employee lifecycle | Centralized directory, employee profiles, reporting hierarchy, onboarding and offboarding. |
| Attendance | IST check-in/check-out, late detection, attendance calendar and regularization workflow. |
| Leave management | Leave balances, overlap validation, manager approvals and transactional updates. |
| Recruitment ATS | Job openings, candidate pipeline, interview tracking, transparent rule-based matching and human-reviewed hiring. |
| Payroll & payslips | Illustrative salary components, unpaid leave deductions and printable payslips. |
| Workforce analytics | Database-driven KPIs, attendance trends, department headcount and payroll charts. |
| HumaX Copilot | Answers authorized workforce questions from real demo database records; optional Gemini commentary when configured. |
| Workplace operations | Performance goals, assets, helpdesk, announcements, calendar and company customization. |

## 🔐 Try all four demo roles

Open the [demo login page](https://humax-hrms.onrender.com/login) and select a one-click role.

| Role | Experience |
|---|---|
| CEO / Super Admin | Executive KPIs, company-wide payroll, settings and audit logs. |
| HR Manager | Manage employees, attendance, leave, recruitment, payroll and tickets. |
| Department Manager | Team dashboard, approvals and goals with restricted salary access. |
| Employee | Personal attendance, leave, payslips, goals and helpdesk. |

Authorization is enforced on the backend using JWT, bcrypt password hashing, HTTP-only cookies and role-based access control (RBAC), rather than only hiding frontend screens.

## 🧰 Technology stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, React Router, Recharts, Lucide React, custom CSS |
| Backend | Node.js, Express, REST APIs, Zod validation |
| Database | SQLite, Prisma ORM, database transactions |
| Authentication | JWT, bcryptjs, HTTP-only cookies, server-side RBAC |
| Security | Helmet, CORS, rate limiting, audit logging |
| Intelligence | Rule-based database analytics; optional Gemini API integration |
| Deployment | Render, GitHub |

## 🏗️ System architecture

```mermaid
flowchart TD
    A[React + Vite frontend] -->|REST API and JWT| B[Express backend]
    B --> C[Authentication, RBAC and validation]
    C --> D[HR business modules and Copilot]
    D --> E[Prisma ORM]
    E --> F[(SQLite demo database)]
```

On Render, Express serves both the compiled frontend and REST endpoints on the same HTTPS origin. HumaX Copilot defaults to deterministic, permission-aware database analytics; Gemini is an optional backend integration and is not required for the public demo.

## ⚙️ Run locally

Prerequisites: Node.js and npm. From the repository root:

```bash
npm run install:all
cp server/.env.example server/.env
npm run db:init
npm run dev
```

Set a strong, unique `JWT_SECRET` in `server/.env`. Never commit real credentials or production data.

- Frontend: `http://localhost:5173`
- API: `http://localhost:5000/api/health`

The database initialization seeds the fictional demo workspace and resets existing demo records. Use it only with a disposable local database.

## ✅ Testing & validation

```bash
npm test
```

All 12 existing acceptance test suites passed in local deployment validation, covering demo authentication, RBAC, reporting relationships, dashboard metrics, employee search, attendance, leave approval, recruitment conversion, payroll calculations and Copilot permissions. The public deployment was separately checked for HTTP health, database summary and all four role logins.

## 📁 Repository structure

```text
HumaX-HRMS/
├── client/             React + Vite frontend
├── server/             Express API, Prisma schema, seed and tests
├── docs/screenshots/   Brand cover and real product screenshots
├── package.json        Root scripts
├── TASKS.md            Build tracker
└── README.md
```

## 📌 Demo limitations

- Public demo accounts and records are fictional and must never be used with real employee information.
- Payroll calculations illustrate workflow automation; they do not implement statutory Indian PF, ESI or TDS compliance.
- Render free hosting can take time to wake up; SQLite changes are not guaranteed to persist across restarts or redeploys.
- A production client deployment would require private access, persistent storage, backups and appropriate security and compliance reviews.

---

<div align="center">
  <strong>Developed by Gouthami Lokare · Ananta Bodha Tech</strong><br>
  <a href="https://humax-hrms.onrender.com/">Live Demo</a> · <a href="https://github.com/LokareGouthami2">GitHub Profile</a>
</div>
