# HumaX HRMS — Project Explanation (Like Teaching a 10-Year-Old)

Imagine **Nexora Digital Technologies** is a big, busy office building with 48 employees. Before HumaX, people kept employee lists on messy sticky notes, wrote attendance on paper clipboards, and shouted leave requests across hallways.

**HumaX HRMS** turns that messy office into a super-organized, smart digital building!

---

## 1. The Office Building Analogy (Connected to Real Code)

| Analogy | Technical Name | What It Does in Real HumaX Code |
|---|---|---|
| **The Reception & Screens** | **Frontend** (`client/`) | Everything you see and click in your browser—buttons, charts, tables, forms. |
| **Reusable LEGO Blocks** | **React** (`client/src/components/UI.jsx`) | Reusable pieces like `DashboardCard`, `DataTable`, `EmployeeAvatar`, and `Modal` used on every page. |
| **The Office Staff Backroom** | **Backend** (`server/`) | Hidden workers who check rules, do math, and never let unauthorized visitors peek at secrets. |
| **The Electricity & Room for Staff** | **Node.js** | Lets JavaScript run outside the browser so our backend office staff can work on the server. |
| **The Mail Sorter** | **Express** (`server/src/app.js`) | Directs incoming requests to the right department: `/api/leave` goes to `leave.routes.js`, `/api/payroll` goes to `payroll.routes.js`. |
| **The Messenger** | **API** (`client/src/services/api.js`) | Carries envelopes (`JSON` requests and responses) back and forth between React (reception) and Express (office staff). |
| **The Filing Room** | **Database** (`server/prisma/dev.db`) | Where all 48 employees, attendance logs, leaves, jobs, and payslips live safely. |
| **The Digital Filing Cabinet** | **SQLite** | A compact, single-file database (`dev.db`) that stores all tables without needing a giant expensive cloud server. |
| **The Smart Librarian** | **Prisma** (`server/prisma/schema.prisma`) | Knows the exact layout of every drawer in the filing room and safely reads/updates records (`prisma.employee.findMany()`, `prisma.$transaction()`). |
| **The Security Guard** | **Authentication** (`POST /api/auth/login`) | Checks your email and password (using `bcryptjs`) before letting you inside the building. |
| **Your Digital ID Badge** | **JWT** (`server/src/middleware/auth.js`) | A tamper-proof digital pass stored in an HTTP-only cookie (`humax_token`) and header so you don't have to re-enter your password on every click. |
| **Room Access Keycard** | **Authorization / RBAC** (`authorizeRoles`) | Even after you enter the building, your keycard decides which rooms you can enter. Neha (`EMPLOYEE`) cannot open the CEO's payroll vault! |
| **Project History Notebook** | **Git** | Records every change you ever made to the code so you can rewind mistakes. |
| **Online Vault for the Notebook** | **GitHub** | Stores a safe backup copy of your project online. |

---

## 2. Important Folders & Files Explained

1. **`package.json` (Root)**: Contains shortcut commands like `npm run dev` (starts backend + frontend together) and `npm run db:init`. If missing, you'd have to run every command manually inside each subfolder.
2. **`server/prisma/schema.prisma`**: The blueprint of the entire filing room (25+ tables like `Employee`, `Attendance`, `LeaveRequest`, `Payroll`, `JobOpening`). Prisma reads this to build the database.
3. **`server/prisma/seed.js` & `seedData.js`**: The setup crew that fills the empty building with Nexora's 48 exact employees (`NX001`–`NX048`), 6 departments, 6 months of attendance & payroll, 24 leave requests, and 35 candidates.
4. **`server/src/server.js` & `app.js`**: Starts Express on port `5000`, activates security guards (`helmet`, `cors`, `rateLimit`), and mounts all `/api/*` routes.
5. **`server/src/middleware/auth.js`**: Runs `authenticate` (checks JWT badge) and `authorizeRoles(...)` (checks keycard permissions) before any protected route executes.
6. **`server/src/utils/hrHelpers.js`**: Shared math and IST (`Asia/Kolkata`) clock helpers—working days, working hours, 50/20/25/5 salary split, and rule-based skill matching.
7. **`client/src/App.jsx`**: The building map (React Router) connecting URLs like `/dashboard`, `/employees`, `/leave`, `/recruitment`, `/payroll`, and `/copilot` to their pages.
8. **`client/src/context/AuthContext.jsx`**: Remembers who is currently logged in across all pages.
9. **`client/src/layouts/AppLayout.jsx`**: Draws the collapsible sidebar, top search bar, notification bell, theme switch, and fictional demo banner.

---

## 3. How the App Starts & Talks

1. You run `npm run dev`.
2. `server/src/server.js` connects Prisma to `server/prisma/dev.db` and listens on `http://localhost:5000`.
3. Vite starts `client/` on `http://localhost:5173`.
4. When your browser opens `http://localhost:5173`, `client/vite.config.js` forwards any `/api/...` calls from port `5173` to Express on port `5000`.

---

## 4. Virtual Business Simulation — 6 Real Stories

### Story 1 — Monday Morning (Neha Checks In)
1. **8:55 AM:** Neha Patel (`NX007`) opens `http://localhost:5173/login`, enters `neha.patel@nexora.example` and `Nexora@2026` (or clicks **Explore as Employee**).
2. `LoginPage.jsx` collects the form data and calls `api.post('/auth/login', ...)` in `client/src/services/api.js`.
3. Express routes it to `server/src/routes/auth.routes.js`.
4. Prisma looks up `user` in SQLite (`prisma.user.findUnique`), and `bcryptjs.compare()` verifies the hashed password.
5. `signToken()` creates a JWT badge, saves it in an HTTP-only cookie, and returns `{ token, user }` with `role: 'EMPLOYEE'`.
6. `DashboardPage.jsx` sees `role === 'EMPLOYEE'` and renders Neha's Employee Dashboard.
7. **Neha clicks "Check In":** `DashboardPage.jsx` (`handleCheckIn`) calls `POST /api/attendance/check-in`.
8. `authenticate` verifies Neha's JWT. Then `attendance.routes.js` uses `getISTDateParts()` (`Asia/Kolkata`), checks she isn't on leave/holiday and hasn't already checked in, checks if time > `09:15`, and runs `prisma.attendance.upsert()` to save `status: "Hybrid"` -> `"Present"`. The dashboard refreshes and replaces "Check In" with "Check Out"!

### Story 2 — Leave Application & Manager Approval
1. Neha opens `/leave` (`LeavePage.jsx`), picks `Casual Leave`, dates, and reason, and clicks Submit (`POST /api/leave`).
2. `leave.routes.js` counts working days (skipping weekends and holidays), checks for overlapping dates, verifies Neha has enough `remainingDays`, and uses `prisma.$transaction()` to create the `LeaveRequest` (`Pending`), move days from `remainingDays` to `pendingDays`, and send a `Notification` to her reporting manager **Aditya Kumar (`NX006`)**.
3. Aditya logs in (`DEPARTMENT_MANAGER`), opens `/leave`, and clicks **Approve** (`PATCH /api/leave/:id/decide`).
4. `leave.routes.js` runs `getAuthorizedTeamIds(req.user)` to verify Neha reports to Aditya. *(If an unrelated manager like Vikram Shah tried to approve Neha's request, the server blocks it with HTTP `403 Access denied`!)*
5. Inside `prisma.$transaction()`, the request becomes `Approved`, `pendingDays` shifts to `usedDays`, `Attendance` records for those dates become `On Leave`, and Neha receives a notification.

### Story 3 — Recruitment to Employee Conversion
1. HR Manager Priya Sharma opens `/recruitment` (`RecruitmentPage.jsx`).
2. Job `JOB-001` (`Python Developer`) lists required skills `['Python', 'SQL', 'FastAPI', 'REST APIs']`. When candidates are stored, `computeRuleBasedSkillMatch()` scores skill overlap transparently (no hidden AI bias!).
3. Priya clicks a candidate card, reviews interview feedback, moves their stage (`PATCH /api/recruitment/applications/:id/stage`) to `Hired`, and clicks **Convert to Employee** (`POST /api/recruitment/applications/:id/convert`).
4. `recruitment.routes.js` checks `if (app.convertedEmployeeId)` to prevent duplicate conversion, then runs a transaction creating a new `Employee` (`NX049`), `SalaryStructure`, `User` login, `LeaveBalance` rows, and 7 `OnboardingTask` items, and stamps `convertedEmployeeId` on the `Application`.

### Story 4 — Month-End Illustrative Payroll
1. Priya opens `/payroll` (`PayrollPage.jsx`) and clicks **Preview Current Month** (`POST /api/payroll/generate`).
2. `payroll.routes.js` reads each active employee's `SalaryStructure` (50% Basic, 20% HRA, 25% Special, 5% Other), subtracts the 5% illustrative deduction plus `(monthlyGross / workingDays) * approvedUnpaidLeaveDays`, and saves `Payroll` rows.
3. Priya clicks **View / Print** to open the printable payslip (`window.print()`).
4. When Neha opens `/payroll`, `payroll.routes.js` forces `where.employeeId = req.user.employeeId`, so Neha can only ever see her own payslips—never her colleagues' salaries.

### Story 5 — CEO Business Review
1. CEO Arjun Mehta (`SUPER_ADMIN`) opens `/dashboard`.
2. `GET /api/dashboard` queries SQLite live: counting active employees (`48`), today's check-ins, pending leave requests, open jobs, and summing `SalaryStructure.monthlyGross`. Nothing is hardcoded!
3. When Neha checks in or Priya hires a candidate, Arjun's KPIs and Recharts graphs update immediately on refresh.

### Story 6 — HumaX Copilot
1. Arjun opens `/copilot` (`CopilotPage.jsx`) and asks: *"How many employees are present today?"*
2. `POST /api/copilot/ask` runs `gatherAuthorizedFacts(req.user)` in `copilot.routes.js`. Because Arjun is `SUPER_ADMIN`, it reads company-wide `Attendance` counts for today (IST) and returns the exact database number in **Rule-Based Smart Analytics Mode**.
3. If Neha (`EMPLOYEE`) asks *"What is the monthly payroll expenditure?"*, `answerRuleBased()` checks her role and refuses company totals while sharing only her own latest net payslip.
4. If `GEMINI_API_KEY` is configured in `server/.env` and the user checks **Include Optional Gemini Advice**, the backend asks Gemini to add commentary grounded strictly in those authorized facts, clearly separated from `Database Facts`.
