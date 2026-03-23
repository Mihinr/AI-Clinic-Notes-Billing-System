# 🏥 AI Clinic System — Setup & Run Instructions

Follow these steps exactly, in order. The entire setup takes approximately **10 minutes**.

---

## Prerequisites

Before you begin, ensure the following are installed on your machine:

| Tool | Minimum Version | Check Command | Download |
|:---|:---|:---|:---|
| **Go** | 1.22+ | `go version` | [go.dev/dl](https://go.dev/dl) |
| **Node.js** | 18+ | `node --version` | [nodejs.org](https://nodejs.org) |
| **npm** | 9+ | `npm --version` | Included with Node.js |
| **PostgreSQL** | 14+ | `psql --version` | [postgresql.org](https://www.postgresql.org/download) |
| **Git** | Any | `git --version` | [git-scm.com](https://git-scm.com) |

You will also need:
- An **OpenAI API Key** with access to `gpt-4o-mini` and `whisper-1`
  - Get one at [platform.openai.com/api-keys](https://platform.openai.com/api-keys)

---

## Step 1 — Clone the Repository

```bash
git clone https://github.com/your-username/AI-Clinic-System.git
cd AI-Clinic-System
```

> If you received the project as a ZIP file, extract it and open a terminal inside the extracted folder.

---

## Step 2 — Database Setup

### 2a — Create the Database

Open a terminal and connect to PostgreSQL:

```bash
psql -U postgres
```

> On Windows, you may need to use: `psql -U postgres -h localhost`
> Enter your PostgreSQL password when prompted.

Inside the `psql` shell, run:

```sql
CREATE DATABASE clinic_db;
\q
```

### 2b — Run the Schema Migration

This creates all the required tables:

```bash
psql -U postgres -d clinic_db -f Backend/migrations/001_create_tables.sql
```

Expected output:
```
DROP TABLE
CREATE TABLE
CREATE TABLE
CREATE TABLE
CREATE TABLE
CREATE TABLE
CREATE TABLE
CREATE TABLE
CREATE TABLE
CREATE TABLE
```

### 2c — Load the Seed Data

This populates the database with sample patients, drugs, lab tests, and a demo visit:

```bash
psql -U postgres -d clinic_db -f Backend/migrations/002_seed_data.sql
```

Expected output:
```
TRUNCATE TABLE
INSERT 0 5      ← 5 sample patients
INSERT 0 10     ← 10 master drugs
INSERT 0 11     ← 11 drug variants with prices
INSERT 0 10     ← 10 lab tests with prices
INSERT 0 1      ← 1 demo visit
...
```

### 2d — Verify the Setup (Optional)

```bash
psql -U postgres -d clinic_db -c "SELECT * FROM patients;"
```

You should see 5 sample patients (John Doe, Jane Smith, etc.).

---

## Step 3 — Backend Setup

### 3a — Navigate to the Backend Folder

```bash
cd Backend
```

### 3b — Create the Environment File

Create a file named `.env` inside the `Backend/` folder:

**Windows (PowerShell):**
```powershell
New-Item .env
notepad .env
```

**macOS / Linux:**
```bash
touch .env
nano .env
```

Paste the following content into the file and save:

```env
# Database connection (adjust username/password/host as needed)
DATABASE_URL=postgres://postgres:YOUR_PASSWORD@localhost:5432/clinic_db

# Your OpenAI API Key
OPENAI_API_KEY=sk-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx

# Server port (optional — defaults to 8080 if not set)
PORT=8080
```

> ⚠️ **Replace `YOUR_PASSWORD`** with your actual PostgreSQL password.
> ⚠️ **Replace the API key** with your real OpenAI API key.
> ⚠️ The `.env` file must be inside the `Backend/` folder, not the project root.

### 3c — Install Go Dependencies

```bash
go mod tidy
```

This downloads all required Go packages. You should see output like:
```
go: downloading github.com/gin-gonic/gin v1.x.x
go: downloading github.com/jackc/pgx/v5 v5.x.x
go: downloading github.com/joho/godotenv v1.x.x
```

### 3d — Start the Backend Server

```bash
go run cmd/server/main.go
```

✅ **Success looks like:**
```
AI Clinic Notes & Billing System Backend Starting...
Server is running on port 8080
[GIN-debug] Listening and serving HTTP on :8080
```

> The backend is now running at **http://localhost:8080**
> You can test it is alive: open a browser and go to `http://localhost:8080/ping` — you should see `{"message":"pong"}`

---

## Step 4 — Frontend Setup

Open a **new terminal window** (keep the backend terminal running).

### 4a — Navigate to the Frontend Folder

```bash
cd Frontend
```

> Make sure you are running this from the project root:
> ```bash
> cd AI-Clinic-System/Frontend
> ```

### 4b — Install Node Dependencies

```bash
npm install
```

This installs React, Vite, Tailwind, Axios, and all other frontend dependencies. 
First time may take 1–2 minutes.

### 4c — Start the Frontend Development Server

```bash
npm run dev
```

✅ **Success looks like:**
```
  VITE v5.x.x  ready in 300ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: http://192.168.x.x:5173/

```

> The frontend is now running at **http://localhost:5173**

---

## Step 5 — Open the Application

Open your browser and navigate to:

```
http://localhost:5173
```

You will see the **AI Clinic Notes & Billing System — Clinical Console**.

---

## Step 6 — Quick Verification Test

Run through this checklist to confirm everything is working:

| Test | How | Expected Result |
|:---|:---|:---|
| ✅ Backend alive | Visit `http://localhost:8080/ping` | `{"message":"pong"}` |
| ✅ Database connected | Open the app — patient dropdown populates | 5 sample patients visible |
| ✅ Master catalog loaded | Type "Par" in a drug reconciliation search | "Paracetamol" appears |
| ✅ AI parsing working | Type a note and click "Extract Intelligence" | Verification panel populates |
| ✅ Voice working | Click the microphone, speak, click stop | Transcribed text appears in notes |
| ✅ Billing working | Visit `/visits` → open Visit 1 → Generate Invoice | Invoice with line items appears |

---

## Running the Application (After Initial Setup)

Every time you want to run the system after the first setup:

**Terminal 1 — Backend:**
```bash
cd AI-Clinic-System/Backend
go run cmd/server/main.go
```

**Terminal 2 — Frontend:**
```bash
cd AI-Clinic-System/Frontend
npm run dev
```

Then open **http://localhost:5173** in your browser.

---

## Project Structure Reference

```
AI-Clinic-System/
├── Backend/
│   ├── cmd/server/main.go          ← Backend entry point
│   ├── internal/                   ← All Go source code
│   ├── migrations/
│   │   ├── 001_create_tables.sql   ← Run first (schema)
│   │   └── 002_seed_data.sql       ← Run second (sample data)
│   ├── .env                        ← YOU CREATE THIS (Step 3b)
│   └── go.mod
│
└── Frontend/
    ├── src/
    │   ├── pages/                  ← React page components
    │   └── services/api.js         ← All API calls
    ├── index.html
    └── package.json
```

---

## Environment Variables Reference

All variables go in `Backend/.env`:

| Variable | Required | Description | Example |
|:---|:---:|:---|:---|
| `DATABASE_URL` | ✅ | Full PostgreSQL connection string | `postgres://postgres:pass@localhost:5432/clinic_db` |
| `OPENAI_API_KEY` | ✅ | Your OpenAI secret API key | `sk-proj-abc123...` |
| `PORT` | ❌ | Backend server port (defaults to `8080`) | `8080` |

---

## Common Errors & Fixes

### ❌ `dial tcp: connection refused` (Backend won't start)

**Cause:** PostgreSQL is not running or the `DATABASE_URL` is wrong.

**Fix:**
- Start PostgreSQL: On Windows, check Services → "postgresql-x64-xx" → Start
- Verify your password and database name in `.env`
- Test manually: `psql -U postgres -d clinic_db`

---

### ❌ `OPENAI_API_KEY is not set` (AI features fail)

**Cause:** The `.env` file is missing or in the wrong folder.

**Fix:**
- Ensure `.env` is inside the `Backend/` folder (not the project root)
- Ensure the key starts with `sk-`
- No spaces around the `=` sign: `OPENAI_API_KEY=sk-abc` ✅ not `OPENAI_API_KEY = sk-abc` ❌

---

### ❌ `relation "patients" does not exist` (Database error)

**Cause:** The migration was not run against the correct database.

**Fix:** Re-run the migration specifying the database explicitly:
```bash
psql -U postgres -d clinic_db -f Backend/migrations/001_create_tables.sql
```

---

### ❌ `Failed to load resource: net::ERR_CONNECTION_REFUSED` (Frontend)

**Cause:** The backend server is not running.

**Fix:** Open a separate terminal and start the backend:
```bash
cd Backend && go run cmd/server/main.go
```

---

### ❌ `Module not found` or `Cannot find package` (Frontend)

**Cause:** Node dependencies were not installed.

**Fix:**
```bash
cd Frontend
npm install
```

---

### ❌ `port 8080 already in use`

**Cause:** Another process is using port 8080.

**Fix (Windows):**
```powershell
netstat -ano | findstr :8080
taskkill /PID <PID_NUMBER> /F
```

**Fix (macOS/Linux):**
```bash
lsof -i :8080
kill -9 <PID>
```

Or change the port in `Backend/.env`: `PORT=8081`

---

## Resetting the Database

If you need to start with a completely clean database (wipe all patients, visits, prescriptions):

```bash
psql -U postgres -d clinic_db -f Backend/migrations/001_create_tables.sql
psql -U postgres -d clinic_db -f Backend/migrations/002_seed_data.sql
```

> ⚠️ This permanently deletes all data. Use only during development.

---

## Technology Versions Used During Development

| Technology | Version |
|:---|:---|
| Go | 1.22 |
| Gin-Gonic | v1.10 |
| pgx | v5 |
| Node.js | 20.x |
| React | 18.x |
| Vite | 5.x |
| Tailwind CSS | 3.x |
| PostgreSQL | 15 |

---

*For questions about the system design, see `README.md`. For API documentation, see the API Reference section in `README.md`.*
