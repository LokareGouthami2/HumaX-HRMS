# HumaX HRMS — Beginner Git & GitHub Publishing Guide

---

## Part 1: Core Concepts Made Simple

- **What is Git?** A local "time machine" (version control software) installed on your computer that saves snapshots of your project files so you can undo mistakes and inspect history.
- **What is GitHub?** A cloud website (`github.com`) that stores your Git repository online so you can back up your code, collaborate, and share your portfolio.
- **Difference between Git and GitHub:** Git is the tool on your laptop; GitHub is the online hosting service for Git repositories.
- **Repository (Repo):** A project folder tracked by Git.
- **Commit:** A saved snapshot of your code at a point in time, with a descriptive message.
- **Branch:** An independent line of development (the default main branch is named `main`).
- **Remote Repository (`origin`):** The online GitHub copy linked to your local folder.
- **How Version Control Protects Your Work:** If you accidentally break a file or lose your laptop, every committed version is safely preserved and recoverable.

---

## Part 2: Exact Windows PowerShell Steps to Publish HumaX

Open PowerShell in `C:\Users\gouth\.gemini\antigravity\scratch\HumaX-HRMS`:

### 1. Check Git Installation
```powershell
git --version
```

### 2. Configure Your Git Username & Email (One-time setup)
```powershell
git config --global user.name "Gouthami Lokare"
git config --global user.email "your-github-email@example.com"
```

### 3. Create a New Repository on GitHub
1. Sign in at `https://github.com`.
2. Click **+** -> **New repository**.
3. Name it `HumaX-HRMS`.
4. **Recommendation:** Select **Private** initially while reviewing everything.
5. **Do NOT** check "Add a README" or ".gitignore" (we already created them).
6. Click **Create repository** and copy the HTTPS URL (e.g. `https://github.com/YOUR_USERNAME/HumaX-HRMS.git`).

### 4. Initialize Git Locally & Review `.gitignore`
```powershell
git init
Get-Content .gitignore
```
Verify `.gitignore` ignores `node_modules/`, `server/.env`, `*.db`, and `client/dist/`. **Never commit `.env`, API keys, or `.db` files!**

### 5. Check Status & Stage Files
```powershell
git status
git add .
git status
```
Double-check the output of `git status` to confirm `server/.env` and `server/prisma/dev.db` are **NOT** listed.

### 6. Create the First Commit & Rename Branch to `main`
```powershell
git commit -m "Initial HumaX HRMS implementation"
git branch -M main
```

### 7. Link Remote & Push to GitHub
Replace `REPOSITORY_URL` with your GitHub repo URL:
```powershell
git remote add origin REPOSITORY_URL
git push -u origin main
```

### 8. Verify Uploaded Files
Refresh your GitHub repository page in the browser. You should see `client/`, `server/`, `docs/`, `README.md`, `TASKS.md`, `.gitignore`, and `.env.example`—with NO `.env` or `node_modules`.

---

## Part 3: Everyday Workflow & Cloning on Another Computer

### Committing Future Updates
```powershell
git status
git add .
git commit -m "Describe what you improved"
git push
```

### Cloning onto Another Computer & Recreating the Database
```powershell
git clone REPOSITORY_URL
cd HumaX-HRMS
npm run install:all
Copy-Item server\.env.example server\.env
npm run db:init
npm run dev
```

---

## Part 4: Troubleshooting Common Git Errors

1. **Authentication failure (`Invalid username or password`):** GitHub no longer accepts account passwords in Git. When prompted by Git Credential Manager, sign in via browser or create a GitHub **Personal Access Token (classic or fine-grained)** and paste it as the password.
2. **`error: remote origin already exists`:** Update the URL instead of adding: `git remote set-url origin REPOSITORY_URL`.
3. **Push rejected (`fetch first`):** Pull remote changes first: `git pull origin main --rebase`, then `git push`.
4. **Merge conflicts:** Open the conflicted file, choose the right code between `<<<<<<<` and `>>>>>>>`, save, then run `git add .` and `git commit`.
5. **Accidentally committed `.env` or secrets:** Immediately remove it from tracking (`git rm --cached server/.env`), rotate any real API keys, and commit the removal before pushing.

---

## Part 5: Making Repository Public & Deployment Notes

### When Ready to Make Public
1. Confirm `server/.env` and `dev.db` are not in your repo (`git ls-files | Select-String ".env"` should only show `server/.env.example`).
2. Confirm README clearly states Nexora is fictional.
3. In GitHub: **Settings -> Danger Zone -> Change repository visibility -> Make public**.

### GitHub Source Code vs. Live App Deployment
- **GitHub Pages** only serves static HTML/CSS/JS files; it **cannot** run an Express Node.js backend or persist a SQLite database file (`dev.db`).
- To deploy a full-stack app publicly in the future:
  - **Option 1 (Single Node VPS / PaaS):** Deploy the Express server (`npm run build` + `npm start`) on a Node-capable platform (Render, Railway, Fly.io, or a small VPS) and switch SQLite to a managed PostgreSQL database for persistent storage.
  - **Option 2 (Split Hosting):** Host `client/dist/` on Vercel/Netlify and `server/` on a Node host with PostgreSQL.
  - Note: Free hosting tiers often sleep or reset ephemeral disks, so do not rely on free-tier local SQLite files for permanent production data.
