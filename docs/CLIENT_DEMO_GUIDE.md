# HumaX HRMS — 7-Minute Client Demonstration Guide

Use this step-by-step script when demonstrating HumaX to prospective freelance clients. Every feature below is live and working in the local application.

> **Before starting:** Ensure `npm run dev` is running, open `http://localhost:5173`, and confirm the database is freshly seeded (`npm run db:seed`).

---

## Minute 1: Introduce Nexora & Business Pain Points
- **Open:** Landing Page (`http://localhost:5173`)
- **What to do:** Scroll briefly through the Hero (`Manage People. Simplify Operations. Grow Smarter.`) and the **Fictional Case Study: Transforming Nexora Operations** section.
- **What to say:** *"HumaX is a customizable HR platform I built to solve the exact problems growing companies face—scattered Excel sheets, attendance confusion, leave approvals lost in chat apps, and manual payroll mistakes. Today I'll walk through a fictional 48-employee startup, Nexora Digital Technologies, running end-to-end on HumaX."*
- **Click:** **Explore Live Demo** (opens `/login`).

## Minute 2: Executive CEO Dashboard & Analytics
- **Open:** Login Page (`/login`) -> Click **Explore as CEO** (Arjun Mehta).
- **What to do:** Point to the KPI cards (`48` Active Employees, Present Today, Pending Approvals, Monthly Gross Payroll) and scroll to the Recharts graphs (Attendance Trends, Department Distribution, Payroll Expenditure). Toggle the **Department Filter** dropdown.
- **What to say:** *"Every number here is computed directly from the database—not static mockups. Leadership gets instant visibility into attendance, headcount growth, hiring funnel, and payroll."*
- **Bonus:** Open **HumaX Copilot** (`/copilot`) and click *"Which department has the most employees?"* to show live rule-based DB analytics.

## Minute 3: Employee Directory, 9-Tab Profile & Org Chart
- **Open:** **Employees** (`/employees`) -> Switch between **Table View** and **Card View**, search `"Neha"`, then click the Eye icon on a profile or go to **Org Chart** (`/org-chart`).
- **What to say:** *"HR can search, filter by department or work mode, export CSVs, and inspect a 9-tab profile covering personal info, attendance, leave, documents, and assigned IT assets. Our interactive Org Chart maps the entire reporting hierarchy."*

## Minute 4: Employee Experience — Attendance & Leave (Neha Patel)
- **Open:** Top-right user menu -> **Sign Out** -> On `/login`, click **Explore as Employee** (Neha Patel).
- **What to do:**
  1. On Neha's Employee Dashboard, click **Check In** (observe status immediately updates with IST timestamp).
  2. Go to **Leave** (`/leave`), click **Apply for Leave**, pick `Casual Leave` for two upcoming weekdays (e.g., `2026-12-21` to `2026-12-22`), enter `"Family celebration"`, and submit.
- **What to say:** *"Employees get a clean self-service workspace: one-click IST check-in, leave balance tracking with automatic overlap and weekend checks, and access to only their own payslips."*

## Minute 5: Manager Approval & Role-Based Security (Aditya Kumar)
- **Open:** **Sign Out** -> On `/login`, click **Explore as Department Manager** (Aditya Kumar).
- **What to do:**
  1. Point out that Aditya only sees Engineering team data and **cannot** see confidential team salaries in `/employees` or company payroll runs.
  2. Go to **Leave** (`/leave`) and click **Approve** on Neha's newly submitted request.
- **What to say:** *"Permissions are enforced on the backend. Aditya can approve leave for his Engineering team—and approving automatically updates Neha's balance, attendance calendar, and notifications inside one database transaction."*

## Minute 6: Recruitment ATS, Onboarding & Illustrative Payroll (Priya Sharma)
- **Open:** **Sign Out** -> On `/login`, click **Explore as HR Manager** (Priya Sharma).
- **What to do:**
  1. Open **Recruitment ATS** (`/recruitment`), click an `Offer` candidate card, show the **Rule-Based Skill Match**, move to `Hired`, and show **Convert to Employee**.
  2. Open **Payroll & Payslips** (`/payroll`) and click **View / Print** on any payslip to show the printable layout.
- **What to say:** *"HR manages the entire hiring pipeline from job opening to one-click employee conversion with onboarding checklists, plus automated illustrative payroll previews and printable payslips."*

## Minute 7: Client Customization & Wrap-Up
- **Open:** **Customization** (`/settings`) and toggle the **Light/Dark Theme** button in the top bar.
- **What to say:** *"HumaX isn't hardcoded to one company. Through Organization Settings, we can configure your company name, logo initials, working hours, grace period, leave policy, and holiday calendar—and deploy a dedicated instance tailored to your exact workflows."*

### Common Client Questions & Answers
- **Q: Does this require expensive AI subscriptions?**  
  *A: No. HumaX runs 100% locally with rule-based analytics and SQLite. Optional Gemini AI commentary can be enabled via a single backend environment variable.*
- **Q: Can this handle statutory PF/TDS payroll for India?**  
  *A: The current payroll engine is illustrative (50/20/25/5 split + custom deductions). Statutory PF/ESI/PT/TDS rules can be added as a tailored Phase 2 customization for your company.*
- **Q: Can it scale beyond 50 employees?**  
  *A: Yes. Switching the Prisma datasource from SQLite to PostgreSQL takes minutes while keeping the exact same application code.*
