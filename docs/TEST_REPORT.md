# HumaX HRMS — Test & Verification Report

**Test Date:** 2026-12-06  
**Environment:** Windows, Node.js `v20.20.0`, npm `10.8.2`, Prisma `5.22.0`, SQLite (`dev.db`)

---

## 1. Automated Tests Executed (`npm test` -> `server/tests/api.test.js`)

All **12** automated integration & workflow test suites executed against a live Express HTTP server and SQLite/Prisma database **PASSED**:

| # | Test Suite | Result | Verified Behaviour |
|---|---|---|---|
| 1 | Seeded Employee & Department Integrity | **PASS** | Exactly 48 initial employees; 6 departments summing to 48 (`EXEC: 3`, `ENG: 23`, `HR: 4`, `PROD: 6`, `SALES: 7`, `FIN: 5`) |
| 2 | Reporting-Manager Hierarchy | **PASS** | All `managerId` foreign keys resolve to valid employee records |
| 3 | Four Demo Logins & Role Assignment | **PASS** | `SUPER_ADMIN`, `HR_MANAGER`, `DEPARTMENT_MANAGER`, and `EMPLOYEE` return valid JWTs and matching roles |
| 4 | CEO Dashboard DB-Driven Metrics | **PASS** | Computes 48 employees, 5 open jobs, and positive monthly payroll from DB records |
| 5 | Employee Search & Filters | **PASS** | `search=Neha Patel&workMode=Hybrid` returns exactly `NX007` |
| 6 | Server-Side RBAC & Salary Confidentiality | **PASS** | Employee blocked (`403`) from `/operations/settings` and `/employees/1`; Department Manager stripped of other employees' `salaryStructure` and blocked (`403`) from `/payroll/generate` |
| 7 | IST Attendance Check-In / Check-Out & Duplicate Guard | **PASS** | Check-in succeeds (or rejects cleanly on weekend/holiday), duplicate check-in returns `409`, check-out succeeds and computes hours |
| 8 | Transactional Leave Submission & Approval | **PASS** | Neha submits 2-day Casual Leave (`2026-12-21` to `2026-12-22`), Aditya approves, `Casual Leave` remaining balance decrements by 2 atomically |
| 9 | HR Employee Create & Edit | **PASS** | HR creates new employee (`201`) and updates designation/workMode (`200`) |
| 10 | ATS Stage Update & Candidate Conversion | **PASS** | Moves `Offer` candidate to `Hired`, converts to Employee (`201`), blocks duplicate conversion (`409`) |
| 11 | Illustrative Payroll Math | **PASS** | `basic + hra + special + other === gross` and `gross - totalDeductions === netSalary` |
| 12 | HumaX Copilot Rule-Based RBAC | **PASS** | CEO receives company employee count; Employee is denied company payroll expenditure |

---

## 2. Production Build Verification (`npm run build`)

- **Command:** `npm run build` (`vite build` in `client/`)
- **Result:** **PASS** (`2204 modules transformed`, built `client/dist/index.html`, CSS, and JS bundle cleanly in 22.63s).

---

## 3. Manual Browser Verification Steps (Recommended After Starting `npm run dev`)

Because automated browser clicking was not executed in a headless browser, verify these UI items manually at `http://localhost:5173`:
1. **Theme Switch:** Click the Sun/Moon icon in the top bar and verify Dark (`#0B1120`) and Light (`#F5F7FB`) themes switch cleanly.
2. **Responsive Layout:** Resize browser window to mobile width (`<768px`) and verify the collapsible drawer opens via the top-left menu button.
3. **Printable Payslip:** Open `/payroll` -> click **View / Print** -> click **Print Payslip** to verify print preview hides navigation bars.
4. **Org Chart:** Open `/org-chart` and expand/collapse Arjun Mehta -> Rahul Verma -> Aditya Kumar.

---

## 4. Known Limitations & Pending Scope

1. **Illustrative Payroll Only:** Uses simplified 50/20/25/5 earnings and 5% illustrative deduction; does not implement Indian statutory PF, ESI, PT, or TDS slabs.
2. **SQLite Single-Node Storage:** Ideal for local demos and small teams; multi-instance cloud deployment requires switching Prisma to PostgreSQL.
3. **Optional Gemini AI:** Requires user-provided `GEMINI_API_KEY` in `server/.env` to display optional AI commentary; defaults to 100% local Rule-Based Smart Analytics Mode without any key.
4. **Attendance Calendar Visual Grid:** Attendance is displayed as a filterable IST log table with month/year selectors; a full visual month-grid calendar widget can be added in a future UI enhancement.
