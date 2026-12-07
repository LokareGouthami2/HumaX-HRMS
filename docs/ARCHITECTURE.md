# HumaX HRMS — System Architecture

## 1. High-Level Overview

HumaX HRMS uses a modular monolithic three-tier architecture designed for zero-cost local execution, strict server-side authorization, and straightforward client customization:

1. **Presentation Layer (`client/`)**: React 18 Single Page Application bundled with Vite. Uses custom CSS variables (`client/src/styles/theme.css`) for Dark/Light themes, `AuthContext` for session state, `Recharts` for data visualization, and `src/services/api.js` for authenticated REST calls.
2. **Application & Security Layer (`server/src/`)**: Express.js REST API secured with `helmet`, `cors`, `express-rate-limit`, `cookie-parser`, JWT verification (`authenticate`), role guards (`authorizeRoles`), and hierarchical team scoping (`getAuthorizedTeamIds`).
3. **Persistence Layer (`server/prisma/`)**: Prisma ORM (`5.22.0`) connected to a local SQLite database (`dev.db`). Critical workflows (leave approval + balance update + calendar sync, candidate-to-employee conversion, offboarding deactivation) execute inside `prisma.$transaction`.

## 2. Database Schema Summary (25+ Models)

- **Core Organization:** `Organization`, `OrganizationSettings`, `Department`
- **Workforce & Identity:** `Employee` (self-referencing `managerId`), `User` (1:1 with `Employee`)
- **Time & Leave:** `Attendance`, `Holiday`, `LeavePolicy`, `LeaveBalance`, `LeaveRequest`
- **Talent & Lifecycle:** `JobOpening`, `Candidate`, `Application`, `Interview`, `OnboardingTask`, `OffboardingRequest`
- **Compensation:** `SalaryStructure`, `Payroll`
- **Engagement & Support:** `Goal`, `PerformanceReview`, `Asset`, `SupportTicket`, `TicketComment`, `Announcement`, `Notification`, `AuditLog`

## 3. Server-Side RBAC Matrix

| Resource | SUPER_ADMIN | HR_MANAGER | DEPARTMENT_MANAGER | EMPLOYEE |
|---|---|---|---|---|
| Company KPIs & Settings | Full | HR + Reports | Team Scoped | Own Only |
| Employee Salary / Payroll Run | Full | Full | Own Payslips Only | Own Payslips Only |
| Leave Approvals | All | All | Direct Team Only | Cannot Approve |
| Recruitment & Hire Conversion | Full | Full | Read Only | Blocked (403) |
| Audit Logs & Demo Reset | Full | Blocked (403) | Blocked (403) | Blocked (403) |

## 4. Future Multi-Tenant SaaS Path

The current version runs a single configurable `Organization` with `OrganizationSettings` so freelancers can rebrand and deploy dedicated instances per client quickly. To evolve into multi-tenant SaaS later:
1. Migrate SQLite to PostgreSQL (`provider = "postgresql"` in `schema.prisma`).
2. Add `organizationId` foreign keys + composite indexes on tenant-owned tables (`Employee`, `Attendance`, `LeaveRequest`, `Payroll`, etc.).
3. Derive `req.tenantId` from the authenticated JWT/subdomain in Express middleware and enforce tenant filtering in all Prisma queries.
