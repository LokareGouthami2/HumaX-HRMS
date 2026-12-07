# HumaX HRMS — Technical Interview Preparation Guide

Developer: **Gouthami Lokare**  
Project Type: AI-assisted freelance software product demonstration

---

## Elevator Pitches

### 30-Second Introduction
*"I built HumaX HRMS, a full-stack workforce management application designed for startups and SMBs. Using React, Node.js, Express, Prisma, and SQLite, it centralizes employee directories, IST attendance, transactional leave workflows, recruitment ATS with hire-to-employee conversion, illustrative payroll, and a rule-based analytics copilot—all secured with JWT authentication and server-side role-based access control."*

### 1-Minute Explanation
*"Many growing startups track HR across disconnected spreadsheets and chat messages, causing payroll errors and zero management visibility. I designed HumaX using a fictional 48-employee startup, Nexora Digital Technologies, as a realistic case study. It supports four user roles—Super Admin, HR Manager, Department Manager, and Employee—with strict backend permissions so managers can approve team leaves without seeing confidential peer salaries. The system runs completely locally with zero paid API dependencies and includes a customization module so the same codebase can be rebranded for freelance clients."*

### 3-Minute Technical Explanation
*"HumaX uses a three-tier monolithic architecture: a React 18 + Vite SPA with a custom CSS variable theme system (Dark/Light) and Recharts on the frontend; a Node.js + Express REST API secured with Helmet, CORS, rate limiting, Zod validation, and JWT cookies on the backend; and SQLite managed through Prisma ORM.*  
*Key technical highlights include:*
1. *Server-side RBAC & hierarchical scoping (`getAuthorizedTeamIds`) to enforce least-privilege access.*
2. *Prisma database transactions (`$transaction`) for multi-step integrity—such as leave approval atomically updating balances and attendance calendars, or converting a hired ATS candidate into an employee with onboarding tasks and salary structure while preventing duplicates.*
3. *Deterministic seeding with 6 months of attendance and payroll history calculated dynamically from joining dates and working-day calendars.*
4. *A rule-based HumaX Copilot that queries authorized DB facts first, with optional Gemini API integration isolated on the backend."*

### 5-Minute Client Presentation
Use the 7-minute walkthrough in [CLIENT_DEMO_GUIDE.md](CLIENT_DEMO_GUIDE.md), condensing Minutes 3–5 into one seamless employee-to-manager lifecycle flow.

---

## Key Interview Questions & Honest Answers

1. **What is HumaX HRMS and why did you build it?**  
   It is a reusable commercial-grade HR management product built for my freelance software portfolio to demonstrate full-stack architecture, RBAC security, and business workflow automation.

2. **What business problems does it solve?**  
   Fragmented employee spreadsheets, manual attendance tracking, lost chat-based leave approvals, disconnected recruitment tracking, and error-prone payroll calculations.

3. **Why did you choose React, Node.js, Express, SQLite, and Prisma?**  
   - **React + Vite:** Fast component reuse, clean SPA routing, and rapid build times.
   - **Node.js + Express:** Unified JavaScript across frontend and backend with lightweight middleware routing.
   - **SQLite + Prisma:** Zero external cloud setup so any client or interviewer can clone and run the entire database locally in seconds, with type-safe schema migrations.

4. **How do authentication and authorization work?**  
   Authentication hashes passwords with `bcryptjs` (`10` salt rounds) and issues a signed JWT stored in an HTTP-only cookie (`humax_token`) and Bearer token. Authorization runs in Express middleware (`authorizeRoles` and route-level checks) before returning any sensitive data like `salaryStructure` or `payroll`.

5. **How do APIs work in HumaX?**  
   The frontend uses a centralized `api.js` wrapper over `fetch`, sending JSON payloads to `/api/*` endpoints validated with `zod`, processed by Express route handlers, and persisted via Prisma.

6. **How do employee management, attendance, leave, recruitment, and payroll work?**  
   - **Employees:** Searchable, paginated directory, 9-tab profiles, recursive org chart, and soft deactivation (`employmentStatus = 'Inactive'`) preserving history.
   - **Attendance:** Uses `Asia/Kolkata` timezone (`Intl.DateTimeFormat`), prevents duplicate check-ins (`409 Conflict`), detects late arrivals after 9:15 AM, calculates working hours, and supports regularization review.
   - **Leave:** Calculates working days excluding weekends/holidays, blocks overlapping dates, checks balances, and executes approval + balance update + calendar sync inside `prisma.$transaction()`.
   - **Recruitment:** Kanban pipeline with rule-based skill matching (`matched / required * 100`) and transactional candidate-to-employee conversion guarded by `convertedEmployeeId`.
   - **Payroll:** Computes illustrative 50/20/25/5 earnings split, 5% standard deduction, and pro-rata unpaid leave deduction, with printable payslips and CSV export.

7. **How does HumaX Copilot work?**  
   By default it runs in **Rule-Based Smart Analytics Mode**, gathering authorized database counts via `gatherAuthorizedFacts(req.user)` and matching intent keywords. If `GEMINI_API_KEY` is configured on the server, it optionally appends Gemini commentary grounded strictly in those authorized facts.

8. **How do you protect confidential information?**  
   Passwords are never returned; salaries are stripped from API responses unless the requester is `SUPER_ADMIN`, `HR_MANAGER`, or the employee themselves; `.env` and `dev.db` are gitignored; and audit logs track sensitive actions.

9. **What development challenges did you encounter and resolve?**  
   - *Department count discrepancy in initial master spec:* Programmatically computed department totals directly from the 48 authoritative employee records rather than hardcoding counts.
   - *Test isolation on SQLite autoincrement IDs:* Updating acceptance tests to query dynamic department IDs rather than assuming static IDs after re-seeding.
   - *Exact search matching:* Adjusting employee search queries when substring matches (e.g., `"Neha"` matching `"Sneha"`) revealed SQLite `LIKE` substring behavior.

10. **What are current limitations & how would you scale/customize it?**  
    - Limitations: Illustrative payroll (not statutory PF/TDS compliant), single-organization SQLite database, and synthetic demo data.
    - Scaling: Swap SQLite for PostgreSQL in `schema.prisma`, add `organizationId` tenant isolation, move file uploads to object storage (S3/R2), and add email/SMTP notifications.
    - Customization: Organization settings already allow changing branding, work timings, holidays, and leave policies without rewriting core logic.

11. **How did you use AI coding tools & what did you verify?**  
    I used AI-assisted development to accelerate boilerplate, schema scaffolding, and documentation, while personally reviewing requirements, verifying the 48 employee master records, inspecting RBAC boundaries, and running the Vite production build and automated HTTP acceptance tests against the real SQLite database.
