# HumaX HRMS — Beginner Local Execution Guide (Windows PowerShell)

This guide explains step by step how to set up, run, stop, reset, and troubleshoot **HumaX HRMS** on Windows using **PowerShell**.

---

## 1. Required Software

You need these free tools installed on your computer:
1. **Node.js** (tested on `v20.20.0`) — runs the backend JavaScript server and build tools.
2. **npm** (tested on `10.8.2`, comes bundled with Node.js) — installs project libraries.
3. **Git** (tested on `2.54.0.windows.1`) — manages source-code version history.
4. A modern web browser (Google Chrome, Microsoft Edge, or Firefox).

---

## 2. Check Node.js Installation

- **Folder:** Anywhere in PowerShell
- **Command:**
  ```powershell
  node -v
  ```
- **What it does:** Prints the installed Node.js version.
- **Why it is necessary:** HumaX's backend (`Express 4.21.2` + `Prisma 5.22.0`) requires Node.js (v18+ or v20 LTS).
- **Expected output:** `v20.20.0` (or another v18/v20/v22 version).
- **If it fails (`node is not recognized`):** Download and install the Node.js LTS Windows Installer from `https://nodejs.org`, then close and reopen PowerShell.

## 3. Check npm Installation

- **Folder:** Anywhere in PowerShell
- **Command:**
  ```powershell
  npm -v
  ```
- **What it does:** Prints the npm package manager version.
- **Why it is necessary:** npm downloads the packages listed in `package.json`.
- **Expected output:** `10.8.2` (or similar).
- **If it fails:** Reinstall Node.js LTS from `https://nodejs.org`.

## 4. Check Git Installation

- **Folder:** Anywhere in PowerShell
- **Command:**
  ```powershell
  git --version
  ```
- **What it does:** Prints the Git version installed on Windows.
- **Why it is necessary:** Needed to track changes and publish to GitHub.
- **Expected output:** `git version 2.54.0.windows.1`
- **If it fails:** Download Git for Windows from `https://git-scm.com/download/win`.

---

## 5. Open PowerShell & Navigate to the Project Folder

- **How to open PowerShell:** Press `Win + X` and click **Terminal** or **Windows PowerShell** (or search `PowerShell` in the Start Menu).
- **Command:**
  ```powershell
  cd C:\Users\gouth\.gemini\antigravity\scratch\HumaX-HRMS
  ```
- **What it does:** Moves your terminal into the `HumaX-HRMS` project root folder.
- **Why it is necessary:** All root npm scripts must be run from inside `HumaX-HRMS`.
- **Expected output:** Your prompt changes to `PS C:\Users\gouth\.gemini\antigravity\scratch\HumaX-HRMS>`.
- **If it fails:** Verify the exact folder path with `dir C:\Users\gouth\.gemini\antigravity\scratch`.

---

## 6. Install Dependencies

- **Folder:** `HumaX-HRMS` (root)
- **Command:**
  ```powershell
  npm run install:all
  ```
- **What it does:** Installs `concurrently` in the root, backend packages in `server/`, and frontend packages in `client/`.
- **Why it is necessary:** Downloads Express, Prisma, React, Vite, Recharts, Lucide icons, bcryptjs, and JWT before running the app.
- **Expected output:** `added ... packages` for root, server, and client with `0` fatal errors.
- **If it fails:** Check your internet connection and run `npm cache clean --force` then retry `npm run install:all`.

---

## 7. Configure Environment Variables

- **Folder:** `HumaX-HRMS`
- **Command (if `server/.env` does not already exist):**
  ```powershell
  Copy-Item server\.env.example server\.env
  ```
- **What it does:** Copies the template configuration file `server/.env.example` to `server/.env`.
- **Why it is necessary:** Tells the backend which port (`5000`), SQLite file (`file:./dev.db`), JWT secret, and frontend URL (`http://localhost:5173`) to use. `GEMINI_API_KEY` can stay blank (`""`) so the app runs 100% locally without paid APIs.
- **Expected output:** No error; `server\.env` exists.
- **If it fails:** Ensure you are in `HumaX-HRMS` and `server\.env.example` exists.

---

## 8–12. Initialize Prisma, Create SQLite Database, Run Migrations & Seed Data

You can do all database steps in one root command or step by step:

### Option A: One-Command Database Setup
- **Folder:** `HumaX-HRMS`
- **Command:**
  ```powershell
  npm run db:init
  ```

### Option B: Step-by-Step (Recommended for Learning)

1. **Generate Prisma Client** (Folder: `HumaX-HRMS\server`):
   ```powershell
   npx prisma generate
   ```
   *Creates the JavaScript database client from `server/prisma/schema.prisma`.* Expected: `Generated Prisma Client (v5.22.0)`.

2. **Create SQLite Database & Run Migration** (Folder: `HumaX-HRMS\server`):
   ```powershell
   npx prisma migrate dev --name init
   ```
   *Creates `server/prisma/dev.db` and applies all 25+ tables.* Expected: `Your database is now in sync with your schema.`

3. **Seed Fictional Nexora Employee Data** (Folder: `HumaX-HRMS\server`):
   ```powershell
   node prisma/seed.js
   ```
   *Populates 1 organization, 6 departments, 48 employees (`NX001`–`NX048`), 6 months of attendance & payroll, 24 leave requests, 5 job openings, 35 candidates, 12 tickets, and 6 announcements.*
   Expected:
   ```text
   Seed validation passed!
   Total employees: 48
   ```
- **If it fails:** Ensure no running Node server has locked `dev.db`, stop running servers (`Ctrl + C`), and re-run `node prisma/seed.js`.

---

## 13–15. Start Backend, Start Frontend & Open in Browser

### Recommended: Start Both with One Command
- **Folder:** `HumaX-HRMS`
- **Command:**
  ```powershell
  npm run dev
  ```
- **What it does:** Starts the Express API on port `5000` and the Vite React frontend on port `5173` simultaneously.
- **Expected output:**
  ```text
  [API] HumaX HRMS API server running on http://localhost:5000
  [WEB] VITE v5.4.11 ready in ... ms
  [WEB] ➜ Local: http://localhost:5173/
  ```

### Alternative: Start Separately in Two PowerShell Windows
- **Terminal 1 (Backend)** — Folder `HumaX-HRMS\server`: `npm run dev`
- **Terminal 2 (Frontend)** — Folder `HumaX-HRMS\client`: `npm run dev`

### Open in Browser
Visit **`http://localhost:5173`** in Chrome or Edge.

---

## 16. Use All Four Fictional Demo Accounts

Click **Explore Live Demo** on the landing page (or go to `http://localhost:5173/login`). Click any of the four demo buttons:
1. **Explore as CEO** (`arjun.mehta@nexora.example`) — `SUPER_ADMIN`
2. **Explore as HR Manager** (`priya.sharma@nexora.example`) — `HR_MANAGER`
3. **Explore as Department Manager** (`aditya.kumar@nexora.example`) — `DEPARTMENT_MANAGER`
4. **Explore as Employee** (`neha.patel@nexora.example`) — `EMPLOYEE`

Manual login password for all fictional accounts: `Nexora@2026`.

---

## 17. Stop the Application

- Click inside the PowerShell window running `npm run dev` and press **`Ctrl + C`**, then type `Y` if prompted.

## 18. Restart It the Next Day

1. Open PowerShell.
2. `cd C:\Users\gouth\.gemini\antigravity\scratch\HumaX-HRMS`
3. `npm run dev`
4. Open `http://localhost:5173`. (Your SQLite database `server/prisma/dev.db` saves all your data!)

## 19. Reset Demonstration Data Safely

- **From UI:** Log in as CEO (`arjun.mehta@nexora.example`) -> **Customization (`/settings`)** -> click **Reset Demo Data**.
- **From PowerShell** (Folder: `HumaX-HRMS`):
  ```powershell
  npm run db:seed
  ```

## 20. Create & Run a Production Build

- **Folder:** `HumaX-HRMS`
- **Commands:**
  ```powershell
  npm run build
  npm start
  ```
- **What it does:** `npm run build` compiles React into `client/dist/`. `npm start` starts the Express server on `http://localhost:5000`, which automatically serves `client/dist/` and all `/api/*` routes together!

---

## 21. Troubleshooting Common Errors

| Issue | Likely Cause | Fix |
|---|---|---|
| `EADDRINUSE: address already in use :::5000` | Another server is already using port 5000 | Stop the previous terminal (`Ctrl+C`) or run `Get-Process node \| Stop-Process` carefully if stuck |
| `PrismaClientInitializationError` | `prisma generate` or `migrate` wasn't run | Run `npm run db:init` from `HumaX-HRMS` |
| `Login failed / Demo account not found` | Database is empty | Run `npm run db:seed` from `HumaX-HRMS` |
| `CORS error` | Accessing frontend from an unexpected URL | Verify `CLIENT_URL="http://localhost:5173"` in `server/.env` |
